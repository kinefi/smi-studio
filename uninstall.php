<?php
/**
 * Fired when the plugin is deleted. Settings and templates are KEPT unless "delete settings" was switched
 * on in the settings. Images are never stored on the server, so there is nothing else to remove.
 *
 * @package SmiStudio
 */

declare(strict_types=1);

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

$smi_site_ids = is_multisite() ? get_sites( array( 'fields' => 'ids', 'number' => 0 ) ) : array( get_current_blog_id() );

foreach ( $smi_site_ids as $smi_site_id ) {
	if ( is_multisite() ) {
		switch_to_blog( (int) $smi_site_id );
	}

	// The update cache is removed whatever the setting says.
	delete_transient( 'smi_update_release' );

	$smi_settings = get_option( 'smi_settings', array() );
	if ( is_array( $smi_settings ) && ! empty( $smi_settings['delete_on_uninstall'] ) ) {
		delete_option( 'smi_settings' );
		delete_option( 'smi_categories' );
		delete_option( 'smi_custom_icons' );
		delete_option( 'smi_common_layout' );
	}

	if ( is_multisite() ) {
		restore_current_blog();
	}
}
