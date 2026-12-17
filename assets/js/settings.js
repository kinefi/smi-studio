/**
 * SMI Studio settings page: category template rows (add, move, remove, import and export) and the logo picker.
 */
( function () {
	'use strict';

	var cfg = window.smiSettingsConfig;
	var body = document.getElementById( 'smi-cat-rows' );
	var tpl = document.getElementById( 'smi-row-template' );
	var msg = document.getElementById( 'smi-cat-msg' );
	if ( ! cfg || ! body || ! tpl ) {
		return;
	}
	var SVG = 'http://www.w3.org/2000/svg';
	var PREFIX = 'smi_categories';

	function say( text ) {
		msg.textContent = text || '';
	}

	function rows() {
		return Array.prototype.slice.call( body.querySelectorAll( '.smi-cat-row' ) );
	}

	function field( row, name ) {
		return row.querySelector( '[name$="[' + name + ']"]' );
	}

	function renumber() {
		rows().forEach( function ( row, i ) {
			Array.prototype.forEach.call( row.querySelectorAll( '[name^="' + PREFIX + '["]' ), function ( el ) {
				el.name = el.name.replace( /^smi_categories\[[^\]]*\]/, PREFIX + '[' + i + ']' );
			} );
		} );
	}

	function preview( row ) {
		var holder = row.querySelector( '.smi-icon-preview' );
		var icon = cfg.icons[ field( row, 'icon' ).value ];
		holder.textContent = '';
		if ( ! icon ) {
			return;
		}
		var svg = document.createElementNS( SVG, 'svg' );
		svg.setAttribute( 'viewBox', '0 0 24 24' );
		svg.setAttribute( 'width', '22' );
		svg.setAttribute( 'height', '22' );
		svg.setAttribute( 'fill', 'none' );
		svg.setAttribute( 'stroke', field( row, 'color' ).value );
		svg.setAttribute( 'stroke-width', String( icon.stroke ) );
		svg.setAttribute( 'stroke-linecap', 'round' );
		svg.setAttribute( 'stroke-linejoin', 'round' );
		icon.paths.forEach( function ( d ) {
			var path = document.createElementNS( SVG, 'path' );
			path.setAttribute( 'd', d );
			svg.appendChild( path );
		} );
		holder.appendChild( svg );
	}

	function addRow( values ) {
		if ( rows().length >= cfg.max ) {
			say( cfg.i18n.maxRows.replace( '%d', cfg.max ) );
			return null;
		}
		var row = tpl.content.querySelector( '.smi-cat-row' ).cloneNode( true );
		body.appendChild( row );
		if ( values ) {
			[ 'name', 'slug', 'tint', 'color', 'accent', 'icon' ].forEach( function ( k ) {
				if ( values[ k ] !== undefined ) {
					field( row, k ).value = String( values[ k ] );
				}
			} );
		}
		preview( row );
		renumber();
		return row;
	}

	function fill( list ) {
		body.textContent = '';
		say( '' );
		list.slice( 0, cfg.max ).forEach( addRow );
	}

	body.addEventListener( 'click', function ( e ) {
		var row = e.target.closest( '.smi-cat-row' );
		if ( ! row ) {
			return;
		}
		if ( e.target.closest( '.smi-remove' ) ) {
			row.remove();
		} else if ( e.target.closest( '.smi-up' ) && row.previousElementSibling ) {
			body.insertBefore( row, row.previousElementSibling );
		} else if ( e.target.closest( '.smi-down' ) && row.nextElementSibling ) {
			body.insertBefore( row.nextElementSibling, row );
		} else {
			return;
		}
		renumber();
	} );

	body.addEventListener( 'input', function ( e ) {
		var row = e.target.closest( '.smi-cat-row' );
		if ( ! row ) {
			return;
		}
		if ( e.target.name && /\[color\]$/.test( e.target.name ) ) {
			// The cover tint follows the colour; an empty value is derived again on the server.
			field( row, 'tint' ).value = '';
		}
		preview( row );
	} );

	document.getElementById( 'smi-add-row' ).addEventListener( 'click', function () {
		addRow( null );
	} );

	document.getElementById( 'smi-from-site' ).addEventListener( 'click', function () {
		fill( cfg.siteCats );
		say( cfg.i18n.fromSite );
	} );

	function current() {
		return rows().map( function ( row ) {
			var out = {};
			[ 'name', 'slug', 'color', 'accent', 'tint', 'icon' ].forEach( function ( k ) {
				out[ k ] = field( row, k ).value;
			} );
			return out;
		} );
	}

	document.getElementById( 'smi-export' ).addEventListener( 'click', function () {
		var data = {
			version: 1,
			brand: document.getElementById( 'smi-brand' ).value,
			byline: document.getElementById( 'smi-byline' ).value,
			categories: current()
		};
		var url = URL.createObjectURL( new Blob( [ JSON.stringify( data, null, 2 ) ], { type: 'application/json' } ) );
		var a = document.createElement( 'a' );
		a.href = url;
		a.download = 'smi-studio-templates.json';
		document.body.appendChild( a );
		a.click();
		a.remove();
		setTimeout( function () {
			URL.revokeObjectURL( url );
		}, 4000 );
	} );

	document.getElementById( 'smi-import' ).addEventListener( 'change', function ( e ) {
		var file = e.target.files[ 0 ];
		e.target.value = '';
		if ( ! file ) {
			return;
		}
		file.text().then( function ( text ) {
			var data = JSON.parse( text );
			if ( ! data || ! Array.isArray( data.categories ) ) {
				throw new Error( 'format' );
			}
			fill( data.categories.filter( function ( c ) {
				return c && typeof c === 'object';
			} ) );
			if ( typeof data.brand === 'string' ) {
				document.getElementById( 'smi-brand' ).value = data.brand.slice( 0, 40 );
			}
			if ( typeof data.byline === 'string' && data.byline ) {
				document.getElementById( 'smi-byline' ).value = data.byline.slice( 0, 40 );
			}
			say( cfg.i18n.imported );
		} ).catch( function () {
			say( cfg.i18n.importFail );
		} );
	} );

	document.getElementById( 'smi-settings-form' ).addEventListener( 'submit', renumber );
	rows().forEach( preview );

	/* Logo picker */
	var pick = document.getElementById( 'smi-logo-pick' );
	var clear = document.getElementById( 'smi-logo-clear' );
	var idInput = document.getElementById( 'smi-logo-id' );
	var holder = document.getElementById( 'smi-logo-preview' );
	var frame = null;

	pick.addEventListener( 'click', function () {
		if ( ! window.wp || ! window.wp.media ) {
			return;
		}
		if ( ! frame ) {
			frame = window.wp.media( { title: cfg.i18n.pickLogo, button: { text: cfg.i18n.useLogo }, library: { type: 'image' }, multiple: false } );
			frame.on( 'select', function () {
				var att = frame.state().get( 'selection' ).first().toJSON();
				idInput.value = String( att.id );
				holder.textContent = '';
				var img = document.createElement( 'img' );
				img.src = ( att.sizes && att.sizes.medium ? att.sizes.medium.url : att.url );
				img.alt = '';
				img.style.cssText = 'max-height:52px;width:auto;';
				holder.appendChild( img );
				clear.hidden = false;
			} );
		}
		frame.open();
	} );

	clear.addEventListener( 'click', function () {
		idInput.value = '0';
		holder.textContent = '';
		clear.hidden = true;
	} );
}() );
