<?php

declare(strict_types=1);

namespace SmiStudio;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Category templates: one entry per post category, holding the colours, ribbon label and icon the image
 * renderer needs. The list lives in the `smi_categories` option; until it is saved the defaults are used.
 */
final readonly class Categories {
	public const OPTION_KEY = 'smi_categories';
	/** Layout shared by all templates; a template's own layout values win over it. */
	public const COMMON_KEY = 'smi_common_layout';
	public const MAX        = 24;
	public const MAX_OFFSET = 800;

	public const CUSTOM_ICONS_KEY = 'smi_custom_icons';
	public const MAX_CUSTOM_ICONS = 40;

	/** Size of all texts together, in percent: [ default, min, max ]. */
	public const TEXT_SCALE = [ 100, 60, 140 ];

	/** Size of the badge, brand and author texts of the cover, in percent: [ default, min, max ]. */
	public const LABEL_SCALE = [ 100, 70, 150 ];

	/** Cover look in percent: key => [ default, min, max ]. dim = dark gradients, tone = colour tint, the rest is the photo. */
	public const LOOK = [
		'dim'        => [ 100, 0, 150 ],
		'tone'       => [ 100, 0, 200 ],
		'brightness' => [ 100, 60, 140 ],
		'contrast'   => [ 106, 70, 150 ],
		'saturate'   => [ 96, 50, 150 ],
	];

	/** Icon drawing data on a 24x24 grid (stroke only): key => [ stroke width, SVG path strings ]. */
	public const ICONS = [
		'pen'        => [
			'stroke' => 1.8,
			'paths'  => [ 'M12 19l7-7 3 3-7 7-3-3z', 'M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z', 'M2 2l7.586 7.586', 'M13 11a2 2 0 1 1-4 0a2 2 0 1 1 4 0' ],
		],
		'newspaper'  => [
			'stroke' => 1.8,
			'paths'  => [ 'M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2', 'M18 14h-8', 'M15 18h-5', 'M10 6h8v4h-8V6Z' ],
		],
		'globe'      => [
			'stroke' => 1.65,
			'paths'  => [ 'M3 13L7 3L11 13', 'M4.3 10H9.7', 'M21.5 14.5a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0', 'M18 14.5a3 6.5 0 1 1-6 0a3 6.5 0 1 1 6 0', 'M8.5 14.5H21.5' ],
		],
		'people'     => [
			'stroke' => 1.65,
			'paths'  => [
				'M9.2 14a2.2 2.2 0 1 1-4.4 0a2.2 2.2 0 1 1 4.4 0',
				'M3 20.5c0-2 1.8-3.3 4-3.3s4 1.3 4 3.3',
				'M19.2 14a2.2 2.2 0 1 1-4.4 0a2.2 2.2 0 1 1 4.4 0',
				'M13 20.5c0-2 1.8-3.3 4-3.3s4 1.3 4 3.3',
				'M8 3.5h8a2.5 2.5 0 0 1 2.5 2.5v2.5A2.5 2.5 0 0 1 16 11h-3l-2.5 2v-2H8A2.5 2.5 0 0 1 5.5 8.5V6A2.5 2.5 0 0 1 8 3.5Z',
				'M9.5 7.2h.01',
				'M12 7.2h.01',
				'M14.5 7.2h.01',
			],
		],
		'layers'     => [
			'stroke' => 1.8,
			'paths'  => [ 'M12 2L2 7l10 5 10-5-10-5z', 'M2 12l10 5 10-5', 'M2 17l10 5 10-5' ],
		],
	];

	/** Colours, accent and icon handed out in turn to the site's own categories. */
	public const PALETTE = [
		[ '#7A1B33', '#DF5676', 'pen' ],
		[ '#213827', '#6BB380', 'newspaper' ],
		[ '#1D3E44', '#68B8C4', 'globe' ],
		[ '#2C3E52', '#82ACD4', 'layers' ],
		[ '#1A1A18', '#DFAF5A', 'people' ],
		[ '#4D5D50', '#AFC4B2', 'newspaper' ],
		[ '#5A2D4C', '#D890C4', 'pen' ],
		[ '#3F4A1E', '#C1D071', 'layers' ],
	];

	/**
	 * Starting templates: one per top-level category of this site (most used first, at most eight), with
	 * colours from PALETTE. A site without categories gets a single general template. Nothing here belongs
	 * to a particular site; the real design is set on the settings page.
	 *
	 * @return array<int, array<string, string>>
	 */
	public static function defaults(): array {
		$rows  = [];
		$terms = function_exists( 'get_terms' ) ? get_terms(
			[
				'taxonomy'   => 'category',
				'hide_empty' => false,
				'parent'     => 0,
				'orderby'    => 'count',
				'order'      => 'DESC',
				'number'     => 9,
			]
		) : [];
		$terms = is_array( $terms ) ? array_values( array_filter( $terms, 'is_object' ) ) : [];

		// WordPress's built-in default category only counts when nothing else exists.
		$default = (int) get_option( 'default_category', 0 );
		if ( count( $terms ) > 1 ) {
			$terms = array_values( array_filter( $terms, static fn( object $t ): bool => (int) $t->term_id !== $default ) );
		}

		foreach ( array_slice( $terms, 0, count( self::PALETTE ) ) as $i => $term ) {
			$rows[] = [ 'name' => (string) $term->name, 'color' => self::PALETTE[ $i ][0], 'accent' => self::PALETTE[ $i ][1], 'icon' => self::PALETTE[ $i ][2] ];
		}
		if ( [] === $rows ) {
			$rows[] = [ 'name' => __( 'Genel', 'smi-studio' ), 'color' => self::PALETTE[0][0], 'accent' => self::PALETTE[0][1], 'icon' => self::PALETTE[0][2] ];
		}

		return self::sanitize( $rows );
	}

	/** @return array<int, array<string, string>> The saved list, or the defaults when nothing valid is saved. */
	public static function all(): array {
		$saved = get_option( self::OPTION_KEY, [] );
		if ( ! is_array( $saved ) || [] === $saved ) {
			return self::defaults();
		}
		$clean = self::sanitize( $saved );
		return [] === $clean ? self::defaults() : $clean;
	}

	/** @return array<string, string>|null */
	public static function find( string $slug ): ?array {
		foreach ( self::all() as $category ) {
			if ( $category['slug'] === $slug ) {
				return $category;
			}
		}
		return null;
	}

	/**
	 * Turkish-aware slug, the same rule as slugify() in assets/js/studio.js.
	 */
	public static function slugify( string $text ): string {
		$map     = [
			'ç' => 'c', 'Ç' => 'c', 'ğ' => 'g', 'Ğ' => 'g', 'ı' => 'i', 'İ' => 'i', 'ö' => 'o', 'Ö' => 'o',
			'ş' => 's', 'Ş' => 's', 'ü' => 'u', 'Ü' => 'u', 'â' => 'a', 'Â' => 'a', 'î' => 'i', 'Î' => 'i',
			'û' => 'u', 'Û' => 'u',
		];
		$cleaned = strtolower( strtr( $text, $map ) );
		$cleaned = trim( (string) preg_replace( '/[^a-z0-9]+/', '-', $cleaned ), '-' );
		return '' === $cleaned ? '' : $cleaned;
	}

	/**
	 * Validates a submitted list: unknown icons fall back to "pen", bad colours are dropped together with
	 * their row, slugs are made unique, and at most MAX rows are kept.
	 *
	 * @param mixed $input Raw list.
	 * @return array<int, array<string, mixed>>
	 */
	public static function sanitize( mixed $input ): array {
		if ( ! is_array( $input ) ) {
			return [];
		}

		$out  = [];
		$seen = [];
		foreach ( $input as $row ) {
			if ( ! is_array( $row ) || count( $out ) >= self::MAX ) {
				continue;
			}
			$name   = sanitize_text_field( (string) ( $row['name'] ?? '' ) );
			$color  = sanitize_hex_color( (string) ( $row['color'] ?? '' ) );
			$accent = sanitize_hex_color( (string) ( $row['accent'] ?? '' ) );
			$slug   = self::slugify( (string) ( '' !== trim( (string) ( $row['slug'] ?? '' ) ) ? $row['slug'] : $name ) );
			if ( '' === $name || '' === $slug || ! $color || ! $accent || isset( $seen[ $slug ] ) ) {
				continue;
			}

			$tint = (string) ( $row['tint'] ?? '' );
			if ( ! preg_match( '/^\d{1,3},\d{1,3},\d{1,3},(0|1|0?\.\d{1,2})$/', $tint ) || max( array_map( 'intval', array_slice( explode( ',', $tint ), 0, 3 ) ) ) > 255 ) {
				$tint = self::derive_tint( $color );
			}

			$icon = (string) ( $row['icon'] ?? '' );
			$seen[ $slug ] = true;
			$out[]         = self::row( $slug, $name, $color, $accent, $tint, isset( self::icons()[ $icon ] ) ? $icon : 'pen', self::sanitize_layout( $row['layout'] ?? [] ) );
		}

		return $out;
	}

	/**
	 * Every icon that can be chosen: the bundled Lucide set plus the five built-in ones (which win on a name clash).
	 *
	 * @return array<string, array{stroke: float, paths: array<int, string>}>
	 */
	public static function icons(): array {
		static $builtin = null;
		if ( null === $builtin ) {
			$builtin = [];
			$lucide  = require SMI_PLUGIN_DIR . 'includes/lucide-icons.php';
			foreach ( $lucide as $key => $paths ) {
				$builtin[ $key ] = [ 'stroke' => 1.8, 'paths' => $paths ];
			}
			$builtin = array_merge( $builtin, self::ICONS );
		}
		return array_merge( $builtin, self::custom_icons() );
	}

	/**
	 * The icons the user uploaded (key "c-…"), already sanitised.
	 *
	 * @return array<string, array<string, mixed>>
	 */
	public static function custom_icons(): array {
		$saved = get_option( self::CUSTOM_ICONS_KEY, [] );
		return is_array( $saved ) ? self::sanitize_custom_icons( $saved ) : [];
	}

	/**
	 * Keeps only well-formed icons: a "c-…" key, up to 12 plain path-data strings, a stroke width, an optional
	 * viewBox and a fill flag. Path data may only contain path commands, numbers and separators, so nothing
	 * executable can be stored. Accepts an array or a JSON string (the settings form posts a string).
	 *
	 * @param mixed $input Raw icons.
	 * @return array<string, array<string, mixed>>
	 */
	public static function sanitize_custom_icons( mixed $input ): array {
		if ( is_string( $input ) ) {
			$input = '' === trim( $input ) ? [] : json_decode( $input, true );
		}
		if ( ! is_array( $input ) ) {
			return [];
		}

		$out = [];
		foreach ( $input as $key => $icon ) {
			if ( count( $out ) >= self::MAX_CUSTOM_ICONS ) {
				break;
			}
			$key = is_string( $key ) ? $key : '';
			if ( ! preg_match( '/^c-[a-z0-9-]{1,30}$/', $key ) || ! is_array( $icon ) || ! is_array( $icon['paths'] ?? null ) ) {
				continue;
			}

			$paths = [];
			foreach ( array_slice( $icon['paths'], 0, 12 ) as $d ) {
				if ( is_string( $d ) && strlen( $d ) <= 6000 && preg_match( '/^[MmLlHhVvCcSsQqTtAaZz0-9\s.,+\-eE]+$/', $d ) ) {
					$paths[] = $d;
				}
			}
			if ( [] === $paths ) {
				continue;
			}

			$clean = [
				'stroke' => round( max( 0.1, min( 40.0, (float) ( $icon['stroke'] ?? 1.8 ) ) ), 2 ),
				'paths'  => $paths,
			];
			if ( ! empty( $icon['fill'] ) ) {
				$clean['fill'] = true;
			}
			$vb = $icon['vb'] ?? null;
			if ( is_array( $vb ) && 4 === count( $vb ) && count( array_filter( $vb, 'is_numeric' ) ) === 4 ) {
				$vb = array_map( 'floatval', array_values( $vb ) );
				if ( $vb[2] > 0 && $vb[3] > 0 && $vb[2] <= 10000 && $vb[3] <= 10000 ) {
					$clean['vb'] = array_map( static fn( $n ) => round( $n, 3 ), $vb );
				}
			}
			$out[ $key ] = $clean;
		}

		return $out;
	}

	/**
	 * Only the icons the given templates use (the studio does not need the whole set).
	 *
	 * @param array<int, array<string, string>> $categories Templates.
	 * @return array<string, array{stroke: float, paths: array<int, string>}>
	 */
	public static function icons_for( array $categories ): array {
		$all = self::icons();
		$out = [ 'pen' => $all['pen'] ];
		foreach ( $categories as $category ) {
			if ( isset( $all[ $category['icon'] ] ) ) {
				$out[ $category['icon'] ] = $all[ $category['icon'] ];
			}
		}
		return $out;
	}

	/** A dark overlay of the category colour (a quarter of its brightness, 46% opaque). */
	public static function derive_tint( string $hex ): string {
		$hex = ltrim( $hex, '#' );
		if ( 3 === strlen( $hex ) ) {
			$hex = $hex[0] . $hex[0] . $hex[1] . $hex[1] . $hex[2] . $hex[2];
		}
		$channels = array_map( static fn( string $pair ): int => (int) round( hexdec( $pair ) * 0.25 ), str_split( $hex, 2 ) );
		return implode( ',', $channels ) . ',0.46';
	}

	/** Elements of the layout that can be moved, per card. */
	public const MOVABLE = [
		'cover' => [ 'title', 'badge', 'brand', 'meta' ],
		'spot'  => [ 'text' ],
	];

	/** @return array<string, mixed> The layout shared by all templates (empty when none is set). */
	public static function common_layout(): array {
		return self::sanitize_layout( get_option( self::COMMON_KEY, [] ) );
	}

	/**
	 * The template's layout: where the movable elements sit (offsets in design units from their standard place)
	 * and the starting text sizes and cover look. Only values that differ from the standard are kept, so an untouched template
	 * has an empty layout. Accepts an array or a JSON string (the settings form posts a string).
	 *
	 * @param mixed $input Raw layout.
	 * @return array<string, mixed>
	 */
	public static function sanitize_layout( mixed $input ): array {
		if ( is_string( $input ) ) {
			$input = '' === trim( $input ) ? [] : json_decode( $input, true );
		}
		if ( ! is_array( $input ) ) {
			return [];
		}

		$out = [];
		foreach ( self::MOVABLE as $card => $elements ) {
			foreach ( $elements as $element ) {
				$pos = $input[ $card ][ $element ] ?? null;
				if ( ! is_array( $pos ) ) {
					continue;
				}
				$x = max( -self::MAX_OFFSET, min( self::MAX_OFFSET, (int) round( (float) ( $pos['x'] ?? 0 ) ) ) );
				$y = max( -self::MAX_OFFSET, min( self::MAX_OFFSET, (int) round( (float) ( $pos['y'] ?? 0 ) ) ) );
				if ( 0 !== $x || 0 !== $y ) {
					$out[ $card ][ $element ] = [ 'x' => $x, 'y' => $y ];
				}
			}
		}

		$title = (int) round( (float) ( $input['titleSize'] ?? 0 ) );
		$text  = (int) round( (float) ( $input['textSize'] ?? 0 ) );
		if ( $title >= 28 && $title <= 96 ) {
			$out['titleSize'] = $title;
		}
		if ( $text >= 20 && $text <= 64 ) {
			$out['textSize'] = $text;
		}

		if ( isset( $input['scale'] ) && is_numeric( $input['scale'] ) ) {
			[ $default, $min, $max ] = self::TEXT_SCALE;
			$scale                   = max( $min, min( $max, (int) round( (float) $input['scale'] ) ) );
			if ( $scale !== $default ) {
				$out['scale'] = $scale;
			}
		}

		if ( isset( $input['labelScale'] ) && is_numeric( $input['labelScale'] ) ) {
			[ $default, $min, $max ] = self::LABEL_SCALE;
			$label                   = max( $min, min( $max, (int) round( (float) $input['labelScale'] ) ) );
			if ( $label !== $default ) {
				$out['labelScale'] = $label;
			}
		}

		foreach ( self::LOOK as $key => [ $default, $min, $max ] ) {
			if ( isset( $input['look'][ $key ] ) && is_numeric( $input['look'][ $key ] ) ) {
				$value = max( $min, min( $max, (int) round( (float) $input['look'][ $key ] ) ) );
				if ( $value !== $default ) {
					$out['look'][ $key ] = $value;
				}
			}
		}

		return $out;
	}

	/** @return array<string, mixed> */
	private static function row( string $slug, string $name, string $color, string $accent, string $tint, string $icon, array $layout = [] ): array {
		return [
			'slug'   => $slug,
			'name'   => $name,
			'color'  => $color,
			'accent' => $accent,
			'tint'   => $tint,
			'icon'   => $icon,
			'layout' => $layout,
		];
	}
}
