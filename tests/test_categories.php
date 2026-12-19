<?php
require __DIR__ . '/wp_stubs.php';

use SmiStudio\Categories;

// Nothing on the site yet: one generic template.
$defaults = Categories::defaults();
check( 1 === count( $defaults ) && 'genel' === $defaults[0]['slug'], 'one generic default without site categories' );

// Defaults come from the site's own top-level categories (the built-in default category is skipped).
update_option( 'default_category', 1 );
$GLOBALS['wp']['terms'] = array(
	(object) array( 'term_id' => 5, 'name' => 'Haberler' ),
	(object) array( 'term_id' => 1, 'name' => 'Uncategorized' ),
	(object) array( 'term_id' => 7, 'name' => 'Söyleşiler' ),
);
$defaults = Categories::defaults();
check( array( 'haberler', 'soylesiler' ) === array_column( $defaults, 'slug' ), 'defaults follow the site categories' );
check( $defaults[0]['color'] !== $defaults[1]['color'], 'each default gets its own palette colour' );
check( $defaults === Categories::sanitize( $defaults ), 'defaults survive sanitising unchanged' );
check( $defaults === Categories::all(), 'defaults used while nothing is saved' );
check( '#' === $defaults[0]['color'][0] && null === Categories::find( 'yok' ) && 'Haberler' === Categories::find( 'haberler' )['name'], 'find by slug' );
$GLOBALS['wp']['terms'] = array();

foreach ( $defaults as $row ) {
	check( isset( Categories::ICONS[ $row['icon'] ] ), $row['slug'] . ' icon exists' );
}
foreach ( Categories::ICONS as $key => $icon ) {
	check( $icon['stroke'] > 0 && count( $icon['paths'] ) >= 1 && ! array_filter( $icon['paths'], static fn( $p ) => ! preg_match( '/^M[\d\s.,a-zA-Z\-]+$/', $p ) ), "icon $key paths are plain path data" );
}

check( 'tercumeler' === Categories::slugify( 'Tercümeler' ) && 'soylemeler' === Categories::slugify( 'Söylemeler' ), 'Turkish slugs' );
check( 'ilk-ikinci' === Categories::slugify( ' İlk / İkinci ' ), 'dotted capital I' );
check( '' === Categories::slugify( '!!!' ), 'empty slug' );

$clean = Categories::sanitize(
	array(
		array( 'name' => 'Köşe Yazıları', 'color' => '#112233', 'accent' => '#abc', 'icon' => 'yok', 'tint' => 'saçma' ),
		array( 'name' => 'Köşe Yazıları', 'color' => '#112233', 'accent' => '#abc' ),
		array( 'name' => 'Kötü renk', 'color' => 'kırmızı', 'accent' => '#abc' ),
		array( 'name' => '', 'color' => '#112233', 'accent' => '#abc' ),
		array( 'slug' => 'ozel', 'name' => 'Özel', 'color' => '#ffffff', 'accent' => '#000', 'icon' => 'layers', 'tint' => '1,2,3,0.5' ),
		'metin',
	)
);
check( 2 === count( $clean ), 'duplicates, bad colours and empty names are dropped' );
check( 'kose-yazilari' === $clean[0]['slug'] && 'pen' === $clean[0]['icon'], 'slug from name, unknown icon falls back' );
check( '4,9,13,0.46' === $clean[0]['tint'], 'bad tint is derived from the colour' );
check( 'ozel' === $clean[1]['slug'] && '1,2,3,0.5' === $clean[1]['tint'] && 'layers' === $clean[1]['icon'], 'valid row kept' );
check( '300,0,0,0.5' !== Categories::sanitize( array( array( 'name' => 'A', 'color' => '#fff', 'accent' => '#000', 'tint' => '300,0,0,0.5' ) ) )[0]['tint'], 'out-of-range tint rejected' );
check( array() === Categories::sanitize( 'x' ), 'non-array input' );

$many = array_map( static fn( $i ) => array( 'name' => "Kategori $i", 'color' => '#fff', 'accent' => '#000' ), range( 1, 40 ) );
check( Categories::MAX === count( Categories::sanitize( $many ) ), 'list is capped' );

update_option( Categories::OPTION_KEY, array( array( 'name' => 'Tek', 'color' => '#123456', 'accent' => '#654321' ) ) );
check( 1 === count( Categories::all() ) && 'tek' === Categories::all()[0]['slug'], 'saved list is used' );
update_option( Categories::OPTION_KEY, array( array( 'name' => '', 'color' => 'x' ) ) );
check( 'genel' === Categories::all()[0]['slug'], 'an unusable saved list falls back to the defaults' );

// Lucide library: bundled, merged with the built-in icons, usable as a template icon.
$icons = Categories::icons();
check( count( $icons ) > 90 && isset( $icons['pen'], $icons['quote'], $icons['people'] ), 'icon library is bundled' );
check( $icons['pen']['paths'] === Categories::ICONS['pen']['paths'], 'built-in icons win on a name clash' );
foreach ( $icons as $key => $icon ) {
	check( ! array_filter( $icon['paths'], static fn( $p ) => ! preg_match( '/^[Mm][\d\s.,a-zA-Z\-]+$/', $p ) ), "icon $key paths are plain path data" );
}
check( 'quote' === Categories::sanitize( array( array( 'name' => 'A', 'color' => '#fff', 'accent' => '#000', 'icon' => 'quote' ) ) )[0]['icon'], 'a Lucide icon is accepted' );
check( 'pen' === Categories::sanitize( array( array( 'name' => 'A', 'color' => '#fff', 'accent' => '#000', 'icon' => '../x' ) ) )[0]['icon'], 'an unknown icon falls back' );
$used = Categories::icons_for( array( array( 'icon' => 'quote' ) ) );
check( array( 'pen', 'quote' ) === array_keys( $used ), 'studio gets only the icons in use' );

// Template layout: offsets clamped, only changes kept, JSON strings accepted, sizes validated.
check( array() === Categories::sanitize_layout( '' ) && array() === Categories::sanitize_layout( 'kırık json' ) && array() === Categories::sanitize_layout( 5 ), 'empty or broken layout is empty' );
$layout = Categories::sanitize_layout( array( 'cover' => array( 'title' => array( 'x' => 12.6, 'y' => -9999 ), 'badge' => array( 'x' => 0, 'y' => 0 ), 'yok' => array( 'x' => 5, 'y' => 5 ) ), 'spot' => array( 'text' => array( 'x' => '7', 'y' => 3 ) ), 'titleSize' => 50, 'textSize' => 5 ) );
check( array( 'cover' => array( 'title' => array( 'x' => 13, 'y' => -800 ) ), 'spot' => array( 'text' => array( 'x' => 7, 'y' => 3 ) ), 'titleSize' => 50 ) === $layout, 'layout is clamped and untouched elements dropped' );
check( $layout === Categories::sanitize_layout( json_encode( $layout ) ), 'layout survives a JSON round trip' );
$row = Categories::sanitize( array( array( 'name' => 'L', 'color' => '#fff', 'accent' => '#000', 'layout' => json_encode( $layout ) ) ) )[0];
check( $layout === $row['layout'] && array() === Categories::sanitize( array( array( 'name' => 'M', 'color' => '#fff', 'accent' => '#000' ) ) )[0]['layout'], 'rows carry their layout' );

// Cover look in the layout: clamped, defaults dropped.
$look = Categories::sanitize_layout( array( 'look' => array( 'dim' => 999, 'tone' => 100, 'brightness' => 90, 'contrast' => 106, 'saturate' => '120', 'x' => 5 ) ) );
check( array( 'look' => array( 'dim' => 150, 'brightness' => 90, 'saturate' => 120 ) ) === $look, 'look is clamped and defaults dropped' );
check( array() === Categories::sanitize_layout( array( 'look' => array( 'dim' => 100, 'contrast' => 106, 'saturate' => 96 ) ) ), 'a look at its defaults leaves no trace' );

// Common layout option.
update_option( Categories::COMMON_KEY, array( 'scale' => 120, 'cover' => array( 'title' => array( 'x' => 5, 'y' => 0 ) ) ) );
check( 120 === Categories::common_layout()['scale'] && 5 === Categories::common_layout()['cover']['title']['x'], 'common layout is read back sanitised' );
update_option( Categories::COMMON_KEY, 'not json' );
check( array() === Categories::common_layout(), 'a broken common layout is empty' );
delete_option( Categories::COMMON_KEY );

// Label scale in the layout.
check( array( 'labelScale' => 130 ) === Categories::sanitize_layout( array( 'labelScale' => 130 ) ) && array( 'labelScale' => 150 ) === Categories::sanitize_layout( array( 'labelScale' => 999 ) ) && array( 'labelScale' => 70 ) === Categories::sanitize_layout( array( 'labelScale' => 1 ) ) && array() === Categories::sanitize_layout( array( 'labelScale' => 100 ) ), 'label scale is clamped, default dropped' );

// Text scale in the layout.
check( array( 'scale' => 120 ) === Categories::sanitize_layout( array( 'scale' => 120 ) ) && array( 'scale' => 140 ) === Categories::sanitize_layout( array( 'scale' => 999 ) ) && array() === Categories::sanitize_layout( array( 'scale' => 100 ) ), 'text scale is clamped, default dropped' );

// Custom icons: only well-formed ones with plain path data are kept.
$good = array( 'c-logo' => array( 'stroke' => 2, 'paths' => array( 'M0 0L10 10', 'm1 1h4' ), 'vb' => array( 0, 0, 32, 32 ), 'fill' => true ) );
$kept = Categories::sanitize_custom_icons( $good );
check( isset( $kept['c-logo'] ) && true === $kept['c-logo']['fill'] && array( 0.0, 0.0, 32.0, 32.0 ) === $kept['c-logo']['vb'], 'a good custom icon is kept' );
check( $kept === Categories::sanitize_custom_icons( json_encode( $good ) ), 'custom icons accept a JSON string' );
check( array() === Categories::sanitize_custom_icons( array( 'logo' => $good['c-logo'] ) ), 'key must start with c-' );
check( array() === Categories::sanitize_custom_icons( array( 'c-x' => array( 'paths' => array( 'M0 0 <script>alert(1)</script>', 'javascript:alert(1)', 'url(#a)' ) ) ) ), 'paths with anything but path data are dropped' );
check( array() === Categories::sanitize_custom_icons( 'kırık' ) && array() === Categories::sanitize_custom_icons( 3 ), 'broken input gives no icons' );
check( array( 'c-big' => array( 'stroke' => 40.0, 'paths' => array( 'M0 0' ) ) ) === Categories::sanitize_custom_icons( array( 'c-big' => array( 'stroke' => 999, 'paths' => array( 'M0 0' ), 'vb' => array( 0, 0, -5, 5 ) ) ) ), 'stroke clamped, a bad viewBox dropped' );
update_option( 'smi_custom_icons', $good );
check( isset( Categories::icons()['c-logo'] ), 'saved custom icons join the library' );
check( 'c-logo' === Categories::sanitize( array( array( 'name' => 'A', 'color' => '#fff', 'accent' => '#000', 'icon' => 'c-logo' ) ) )[0]['icon'], 'a template can use a custom icon' );
delete_option( 'smi_custom_icons' );
check( ! isset( Categories::icons()['c-logo'] ), 'removing the icon removes it from the library' );
