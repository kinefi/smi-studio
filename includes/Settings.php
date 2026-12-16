<?php

declare(strict_types=1);

namespace SmiStudio;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** General settings, stored in the `smi_settings` option. */
final readonly class Settings {
	public const OPTION_KEY = 'smi_settings';

	/** @return array<string, mixed> */
	public static function defaults(): array {
		return [
			'brand_name'          => 'EL YAZMALARI',
			'byline_fallback'     => 'EL YAZMALARI',
			'allowed_roles'       => [ 'editor', 'author' ],
			'delete_on_uninstall' => 0,
		];
	}

	/** @return array<string, mixed> */
	public static function get(): array {
		$saved = get_option( self::OPTION_KEY, [] );
		return wp_parse_args( is_array( $saved ) ? $saved : [], self::defaults() );
	}

	/**
	 * @param mixed                 $input Raw form data.
	 * @param array<string, string> $roles Existing role slugs => names (defaults to the site's editable roles).
	 * @return array<string, mixed>
	 */
	public static function sanitize( mixed $input, ?array $roles = null ): array {
		$data     = is_array( $input ) ? $input : [];
		$defaults = self::defaults();
		$roles    = $roles ?? self::assignable_roles();

		$allowed = [];
		foreach ( is_array( $data['allowed_roles'] ?? null ) ? $data['allowed_roles'] : [] as $role ) {
			$role = sanitize_key( (string) $role );
			// Administrators always have access, so they are never stored.
			if ( 'administrator' !== $role && isset( $roles[ $role ] ) ) {
				$allowed[ $role ] = $role;
			}
		}

		return [
			'brand_name'          => mb_substr( sanitize_text_field( (string) ( $data['brand_name'] ?? '' ) ), 0, 40 ),
			'byline_fallback'     => mb_substr( sanitize_text_field( (string) ( $data['byline_fallback'] ?? '' ) ), 0, 40 ) ?: $defaults['byline_fallback'],
			'allowed_roles'       => array_values( $allowed ),
			'delete_on_uninstall' => empty( $data['delete_on_uninstall'] ) ? 0 : 1,
		];
	}

	/** @return array<string, string> Role slug => translated name. */
	public static function assignable_roles(): array {
		if ( ! function_exists( 'wp_roles' ) ) {
			return [];
		}
		$names = [];
		foreach ( wp_roles()->get_names() as $slug => $name ) {
			$names[ (string) $slug ] = translate_user_role( (string) $name );
		}
		return $names;
	}
}
