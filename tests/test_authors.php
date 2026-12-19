<?php
require __DIR__ . '/wp_stubs.php';

use SmiStudio\Authors;

if ( ! function_exists( 'apply_filters' ) ) {
	function apply_filters( $tag, $value ) {
		return $value;
	}
}
if ( ! function_exists( 'get_post' ) ) {
	function get_post( $id ) {
		return (object) array( 'ID' => $id, 'post_author' => 7 );
	}
}
if ( ! function_exists( 'get_the_author_meta' ) ) {
	function get_the_author_meta( $field, $user_id ) {
		return 7 === $user_id ? 'Yönetici' : '';
	}
}

// Without an authors plugin the post author is used.
check( array( 'Yönetici' ) === Authors::names( 5 ), 'falls back to the post author' );

// PublishPress Authors wins over the post author.
if ( ! function_exists( 'get_multiple_authors' ) ) { // Conditional, so PHP does not define it before the first check.
	function get_multiple_authors( $post_id ) {
		return array( (object) array( 'display_name' => ' Ayşe Kaya ' ), (object) array( 'display_name' => '' ), (object) array( 'display_name' => 'Ali Demir' ) );
	}
}
check( array( 'Ayşe Kaya', 'Ali Demir' ) === Authors::names( 5 ), 'PublishPress Authors names are used, blanks dropped' );
