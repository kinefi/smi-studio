<?php
require __DIR__ . '/wp_stubs.php';

use SmiStudio\Categories;

$defaults = Categories::defaults();
check( 6 === count( $defaults ), 'six default categories' );
check( array( 'yazmalar', 'haber-yorum', 'tercumeler', 'forum', 'soylemeler', 'derlemeler' ) === array_column( $defaults, 'slug' ), 'default slugs' );
check( $defaults === Categories::sanitize( $defaults ), 'defaults survive sanitising unchanged' );
check( $defaults === Categories::all(), 'defaults used while nothing is saved' );
check( '#7A1B33' === Categories::find( 'yazmalar' )['color'] && null === Categories::find( 'yok' ), 'find by slug' );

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
check( 6 === count( Categories::all() ), 'an unusable saved list falls back to the defaults' );
