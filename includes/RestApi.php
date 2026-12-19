<?php
/**
 * REST endpoint that saves the studio's current layout as the category template's layout.
 *
 * @package SmiStudio
 */

declare(strict_types=1);

namespace SmiStudio;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class RestApi {
	public const NAMESPACE_ = 'smi-studio/v1';

	public function register(): void {
		add_action( 'rest_api_init', [ $this, 'routes' ] );
	}

	public function routes(): void {
		register_rest_route(
			self::NAMESPACE_,
			'/authors/(?P<id>\d+)',
			[
				'methods'             => 'GET',
				'callback'            => [ $this, 'authors' ],
				'permission_callback' => static fn( $request ): bool => current_user_can( 'edit_post', (int) $request['id'] ),
			]
		);

		register_rest_route(
			self::NAMESPACE_,
			'/template',
			[
				'methods'             => 'POST',
				'callback'            => [ $this, 'save_template' ],
				'permission_callback' => static fn(): bool => current_user_can( 'manage_options' ),
				'args'                => [
					'slug'   => [
						'type'     => 'string',
						'required' => true,
					],
					'layout' => [
						'type'     => 'object',
						'required' => true,
					],
				],
			]
		);
	}

	/**
	 * @param \WP_REST_Request $request Request with the post ID.
	 * @return \WP_REST_Response
	 */
	public function authors( $request ) {
		return rest_ensure_response( [ 'names' => Authors::names( (int) $request['id'] ) ] );
	}

	/**
	 * @param \WP_REST_Request $request Request with the template slug and the layout.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public function save_template( $request ) {
		$slug = sanitize_key( (string) $request->get_param( 'slug' ) );
		$rows = Categories::all();

		foreach ( $rows as $i => $row ) {
			if ( $row['slug'] === $slug ) {
				$rows[ $i ]['layout'] = Categories::sanitize_layout( $request->get_param( 'layout' ) );
				update_option( Categories::OPTION_KEY, Categories::sanitize( $rows ) );
				return rest_ensure_response( [ 'layout' => $rows[ $i ]['layout'] ] );
			}
		}

		return new \WP_Error( 'smi_no_template', __( 'Şablon bulunamadı.', 'smi-studio' ), [ 'status' => 404 ] );
	}
}
