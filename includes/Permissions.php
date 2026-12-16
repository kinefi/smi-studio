<?php

declare(strict_types=1);

namespace SmiStudio;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Who may generate images. One capability, `smi_studio`, is worked out per request: administrators (anyone
 * who may manage options) always have it, other roles only when ticked in the settings. No role is changed
 * and nothing is written to the database.
 */
final readonly class Permissions {
	public const CAP = 'smi_studio';

	public function register(): void {
		add_filter( 'user_has_cap', [ $this, 'grant' ], 10, 4 );
	}

	/**
	 * @param array<string, bool> $allcaps The user's capabilities.
	 * @param array<int, string>  $caps    The capabilities being checked.
	 * @param array<int, mixed>   $args    Check arguments.
	 * @param object              $user    The user.
	 * @return array<string, bool>
	 */
	public function grant( array $allcaps, array $caps, array $args, object $user ): array {
		if ( ! in_array( self::CAP, $caps, true ) ) {
			return $allcaps;
		}

		if ( ! empty( $allcaps['manage_options'] ) ) {
			$allcaps[ self::CAP ] = true;
			return $allcaps;
		}

		$allowed = Settings::get()['allowed_roles'];
		$roles   = is_array( $user->roles ?? null ) ? $user->roles : [];
		if ( is_array( $allowed ) && array_intersect( $roles, $allowed ) ) {
			$allcaps[ self::CAP ] = true;
		}

		return $allcaps;
	}
}
