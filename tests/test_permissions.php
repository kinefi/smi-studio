<?php
require __DIR__ . '/wp_stubs.php';

use SmiStudio\Permissions;

$perm = new Permissions();
$user = static fn( array $roles ): object => (object) array( 'roles' => $roles );

$r = $perm->grant( array( 'manage_options' => true ), array( 'smi_studio' ), array(), $user( array( 'administrator' ) ) );
check( ! empty( $r['smi_studio'] ), 'administrators always have access' );

$r = $perm->grant( array(), array( 'smi_studio' ), array(), $user( array( 'editor' ) ) );
check( ! empty( $r['smi_studio'] ), 'editor allowed by default' );
$r = $perm->grant( array(), array( 'smi_studio' ), array(), $user( array( 'subscriber' ) ) );
check( empty( $r['smi_studio'] ), 'subscriber not allowed by default' );

update_option( 'smi_settings', array( 'allowed_roles' => array( 'subscriber' ) ) );
$r = $perm->grant( array(), array( 'smi_studio' ), array(), $user( array( 'subscriber' ) ) );
check( ! empty( $r['smi_studio'] ), 'a ticked role is allowed' );
$r = $perm->grant( array(), array( 'smi_studio' ), array(), $user( array( 'editor' ) ) );
check( empty( $r['smi_studio'] ), 'an unticked role is not' );

$r = $perm->grant( array( 'read' => true ), array( 'edit_posts' ), array(), $user( array( 'subscriber' ) ) );
check( array( 'read' => true ) === $r, 'other capabilities untouched' );
$r = $perm->grant( array(), array( 'smi_studio' ), array(), (object) array() );
check( empty( $r['smi_studio'] ), 'a user without roles' );
