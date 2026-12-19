<?php
/**
 * Finds the real byline of a post: PublishPress Authors or Co-Authors Plus when active, else the post author.
 *
 * @package SmiStudio
 */

declare(strict_types=1);

namespace SmiStudio;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Authors {
	/**
	 * Display names of the post's authors, in order.
	 *
	 * @param int $post_id Post ID.
	 * @return string[]
	 */
	public static function names( int $post_id ): array {
		$names = [];

		if ( function_exists( 'get_multiple_authors' ) ) {
			// PublishPress Authors.
			$names = self::display_names( get_multiple_authors( $post_id ) );
		}

		if ( ! $names && function_exists( 'get_coauthors' ) ) {
			// Co-Authors Plus.
			$names = self::display_names( get_coauthors( $post_id ) );
		}

		if ( ! $names ) {
			$post = get_post( $post_id );
			if ( $post ) {
				$name = (string) get_the_author_meta( 'display_name', (int) $post->post_author );
				if ( '' !== $name ) {
					$names = [ $name ];
				}
			}
		}

		/**
		 * Filters the author names SMI Studio puts on the images.
		 *
		 * @param string[] $names   Author display names.
		 * @param int      $post_id Post ID.
		 */
		$names = apply_filters( 'smi_studio_post_authors', $names, $post_id );

		return array_values( array_filter( array_map( 'strval', (array) $names ), static fn( string $n ): bool => '' !== trim( $n ) ) );
	}

	/**
	 * @param mixed $authors List of author objects (users or guest authors).
	 * @return string[]
	 */
	private static function display_names( $authors ): array {
		$out = [];
		foreach ( (array) $authors as $author ) {
			if ( is_object( $author ) && isset( $author->display_name ) && '' !== trim( (string) $author->display_name ) ) {
				$out[] = trim( (string) $author->display_name );
			}
		}
		return $out;
	}
}
