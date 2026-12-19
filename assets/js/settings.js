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

	function iconSvg( icon, color, size ) {
		var svg = document.createElementNS( SVG, 'svg' );
		svg.setAttribute( 'viewBox', icon.vb ? icon.vb.join( ' ' ) : '0 0 24 24' );
		svg.setAttribute( 'width', String( size ) );
		svg.setAttribute( 'height', String( size ) );
		if ( icon.fill ) {
			svg.setAttribute( 'fill', color );
			svg.setAttribute( 'stroke', 'none' );
		} else {
			svg.setAttribute( 'fill', 'none' );
			svg.setAttribute( 'stroke', color );
			svg.setAttribute( 'stroke-width', String( icon.stroke ) );
		}
		svg.setAttribute( 'stroke-linecap', 'round' );
		svg.setAttribute( 'stroke-linejoin', 'round' );
		icon.paths.forEach( function ( d ) {
			var path = document.createElementNS( SVG, 'path' );
			path.setAttribute( 'd', d );
			svg.appendChild( path );
		} );
		return svg;
	}

	function preview( row ) {
		var holder = row.querySelector( '.smi-icon-preview' );
		var icon = cfg.icons[ field( row, 'icon' ).value ];
		holder.textContent = '';
		if ( icon ) {
			holder.appendChild( iconSvg( icon, field( row, 'color' ).value, 22 ) );
		}
	}

	function layoutOf( row ) {
		var raw = field( row, 'layout' ).value;
		try {
			return raw ? JSON.parse( raw ) : {};
		} catch ( err ) {
			return {};
		}
	}

	function hasLayout( l ) {
		return Object.keys( l || {} ).some( function ( k ) {
			return typeof l[ k ] === 'object' ? Object.keys( l[ k ] ).length > 0 : !! l[ k ];
		} );
	}

	var commonField = document.getElementById( 'smi-common-layout' );

	function commonLayout() {
		try {
			return commonField && commonField.value ? JSON.parse( commonField.value ) : {};
		} catch ( err ) {
			return {};
		}
	}

	function layoutState( row ) {
		var custom = hasLayout( layoutOf( row ) );
		row.querySelector( '.smi-layout-state' ).textContent = custom ? cfg.i18n.layoutCustom : ( hasLayout( commonLayout() ) ? cfg.i18n.layoutCommon : '' );
		row.querySelector( '.smi-layout-back' ).hidden = ! custom;
	}

	function commonState() {
		var has = hasLayout( commonLayout() );
		document.getElementById( 'smi-common-state' ).textContent = has ? cfg.i18n.layoutCustom : '';
		rows().forEach( layoutState );
	}

	/* Icon picker: one shared dialog with a search box and a grid of the bundled icons. */
	var picker = null;
	var pickerRow = null;

	function closePicker() {
		if ( picker ) {
			picker.remove();
			picker = null;
			document.removeEventListener( 'keydown', onPickerKey );
		}
	}

	function onPickerKey( e ) {
		if ( e.key === 'Escape' ) {
			closePicker();
		}
	}

	function openPicker( row ) {
		closePicker();
		pickerRow = row;
		var current = field( row, 'icon' ).value;
		var search = document.createElement( 'input' );
		search.type = 'search';
		search.className = 'regular-text';
		search.placeholder = cfg.i18n.searchIcons;
		var grid = document.createElement( 'div' );
		grid.className = 'smi-picker-grid';
		Object.keys( cfg.icons ).sort().forEach( function ( key ) {
			var b = document.createElement( 'button' );
			b.type = 'button';
			b.className = 'smi-picker-item' + ( key === current ? ' is-active' : '' );
			b.title = key;
			b.setAttribute( 'data-key', key );
			b.setAttribute( 'aria-label', key );
			b.appendChild( iconSvg( cfg.icons[ key ], '#1d2327', 26 ) );
			grid.appendChild( b );
		} );
		var close = document.createElement( 'button' );
		close.type = 'button';
		close.className = 'button';
		close.textContent = cfg.i18n.close;
		var box = document.createElement( 'div' );
		box.className = 'smi-picker-box';
		box.setAttribute( 'role', 'dialog' );
		box.setAttribute( 'aria-label', cfg.i18n.pickIcon );
		box.appendChild( search );
		box.appendChild( grid );
		box.appendChild( close );
		picker = document.createElement( 'div' );
		picker.className = 'smi-picker';
		picker.appendChild( box );
		document.body.appendChild( picker );
		document.addEventListener( 'keydown', onPickerKey );
		search.focus();

		search.addEventListener( 'input', function () {
			var q = search.value.trim().toLowerCase();
			Array.prototype.forEach.call( grid.children, function ( b ) {
				b.hidden = q !== '' && b.getAttribute( 'data-key' ).indexOf( q ) === -1;
			} );
		} );
		grid.addEventListener( 'click', function ( e ) {
			var b = e.target.closest( '.smi-picker-item' );
			if ( b && pickerRow ) {
				field( pickerRow, 'icon' ).value = b.getAttribute( 'data-key' );
				preview( pickerRow );
				closePicker();
			}
		} );
		close.addEventListener( 'click', closePicker );
		picker.addEventListener( 'click', function ( e ) {
			if ( e.target === picker ) {
				closePicker();
			}
		} );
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
			if ( values.layout && typeof values.layout === 'object' && Object.keys( values.layout ).length ) {
				field( row, 'layout' ).value = JSON.stringify( values.layout );
			}
		}
		preview( row );
		layoutState( row );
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
		if ( e.target.closest( '.smi-icon-btn' ) ) {
			openPicker( row );
			return;
		}
		if ( e.target.closest( '.smi-layout-back' ) ) {
			field( row, 'layout' ).value = '';
			layoutState( row );
			return;
		}
		if ( e.target.closest( '.smi-layout-btn' ) ) {
			if ( window.SmiLayoutEditor ) {
				window.SmiLayoutEditor.open( {
					name: field( row, 'name' ).value || '',
					color: field( row, 'color' ).value,
					accent: field( row, 'accent' ).value,
					tint: field( row, 'tint' ).value,
					icon: field( row, 'icon' ).value,
					layout: window.SmiStudio.mergeLayout( commonLayout(), layoutOf( row ) )
				}, function ( layout ) {
					layout = window.SmiStudio.diffLayout( layout, commonLayout() );
					field( row, 'layout' ).value = hasLayout( layout ) ? JSON.stringify( layout ) : '';
					layoutState( row );
				} );
			}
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

	document.getElementById( 'smi-common-btn' ).addEventListener( 'click', function () {
		if ( ! window.SmiLayoutEditor ) {
			return;
		}
		var first = rows()[ 0 ];
		window.SmiLayoutEditor.open( {
			name: cfg.i18n.commonName,
			color: first ? field( first, 'color' ).value : '#2C3E52',
			accent: first ? field( first, 'accent' ).value : '#82ACD4',
			tint: first ? field( first, 'tint' ).value : '',
			icon: first ? field( first, 'icon' ).value : 'pen',
			layout: commonLayout()
		}, function ( layout ) {
			commonField.value = hasLayout( layout ) ? JSON.stringify( layout ) : '';
			commonState();
		} );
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
			out.layout = layoutOf( row );
			return out;
		} );
	}

		/* ---------- Own SVG icons ---------- */
	var customField = document.getElementById( 'smi-custom-icons' );
	var customList = document.getElementById( 'smi-custom-list' );
	var custom = {};
	try {
		custom = customField && customField.value ? JSON.parse( customField.value ) : {};
	} catch ( err ) {
		custom = {};
	}
	if ( ! custom || Array.isArray( custom ) || typeof custom !== 'object' ) {
		custom = {};
	}
	var PATH_RE = /^[MmLlHhVvCcSsQqTtAaZz0-9\s.,+\-eE]+$/;
	var SHAPES = { path: 1, circle: 1, ellipse: 1, rect: 1, line: 1, polyline: 1, polygon: 1 };

	function num( v ) {
		var s = ( '' + Math.round( v * 10000 ) / 10000 );
		return s === '-0' ? '0' : s;
	}

	function shapeToPath( node ) {
		var tag = node.localName.toLowerCase();
		var g = function ( k, d ) {
			var v = parseFloat( node.getAttribute( k ) );
			return isNaN( v ) ? ( d || 0 ) : v;
		};
		if ( tag === 'path' ) {
			return node.getAttribute( 'd' ) || '';
		}
		if ( tag === 'circle' || tag === 'ellipse' ) {
			var rx = tag === 'circle' ? g( 'r' ) : g( 'rx' );
			var ry = tag === 'circle' ? g( 'r' ) : g( 'ry' );
			if ( rx <= 0 || ry <= 0 ) {
				return '';
			}
			return 'M' + num( g( 'cx' ) - rx ) + ' ' + num( g( 'cy' ) ) + 'a' + num( rx ) + ' ' + num( ry ) + ' 0 1 1 ' + num( 2 * rx ) + ' 0a' + num( rx ) + ' ' + num( ry ) + ' 0 1 1 ' + num( -2 * rx ) + ' 0';
		}
		if ( tag === 'line' ) {
			return 'M' + num( g( 'x1' ) ) + ' ' + num( g( 'y1' ) ) + 'L' + num( g( 'x2' ) ) + ' ' + num( g( 'y2' ) );
		}
		if ( tag === 'polyline' || tag === 'polygon' ) {
			var pts = ( node.getAttribute( 'points' ) || '' ).match( /-?\d*\.?\d+(?:e[-+]?\d+)?/gi ) || [];
			var out = [];
			for ( var i = 0; i + 1 < pts.length; i += 2 ) {
				out.push( pts[ i ] + ' ' + pts[ i + 1 ] );
			}
			return out.length ? 'M' + out.join( 'L' ) + ( tag === 'polygon' ? 'Z' : '' ) : '';
		}
		var x = g( 'x' );
		var y = g( 'y' );
		var w = g( 'width' );
		var h = g( 'height' );
		if ( w <= 0 || h <= 0 ) {
			return '';
		}
		var rxx = Math.min( g( 'rx', g( 'ry' ) ), w / 2 );
		var ryy = Math.min( g( 'ry', g( 'rx' ) ), h / 2 );
		if ( ! rxx && ! ryy ) {
			return 'M' + num( x ) + ' ' + num( y ) + 'H' + num( x + w ) + 'V' + num( y + h ) + 'H' + num( x ) + 'Z';
		}
		return 'M' + num( x + rxx ) + ' ' + num( y ) + 'H' + num( x + w - rxx ) + 'a' + num( rxx ) + ' ' + num( ryy ) + ' 0 0 1 ' + num( rxx ) + ' ' + num( ryy ) +
			'V' + num( y + h - ryy ) + 'a' + num( rxx ) + ' ' + num( ryy ) + ' 0 0 1 ' + num( -rxx ) + ' ' + num( ryy ) +
			'H' + num( x + rxx ) + 'a' + num( rxx ) + ' ' + num( ryy ) + ' 0 0 1 ' + num( -rxx ) + ' ' + num( -ryy ) +
			'V' + num( y + ryy ) + 'a' + num( rxx ) + ' ' + num( ryy ) + ' 0 0 1 ' + num( rxx ) + ' ' + num( -ryy ) + 'Z';
	}

	/**
	 * Turns an SVG file into an icon: only plain shapes are read (scripts, styles, images, links, filters and
	 * everything else are ignored), transforms are refused, and the result is path data plus a viewBox.
	 * Returns { icon } or { error } (an i18n key).
	 */
	function svgToIcon( text, mode ) {
		var doc = new DOMParser().parseFromString( text, 'image/svg+xml' );
		var root = doc.documentElement;
		if ( doc.querySelector( 'parsererror' ) || ! root || root.localName.toLowerCase() !== 'svg' ) {
			return { error: 'svgInvalid' };
		}
		var vb = ( root.getAttribute( 'viewBox' ) || '' ).trim().split( /[\s,]+/ ).map( parseFloat );
		if ( vb.length !== 4 || vb.some( isNaN ) || vb[ 2 ] <= 0 || vb[ 3 ] <= 0 ) {
			var w = parseFloat( root.getAttribute( 'width' ) );
			var h = parseFloat( root.getAttribute( 'height' ) );
			vb = w > 0 && h > 0 ? [ 0, 0, w, h ] : [ 0, 0, 24, 24 ];
		}
		var paths = [];
		var strokeWidth = 0;
		var sawStroke = false;
		var sawFill = false;
		var bad = '';
		( function walk( node, inherit ) {
			Array.prototype.forEach.call( node.children, function ( c ) {
				var tag = c.localName.toLowerCase();
				if ( c.getAttribute( 'transform' ) && ( tag === 'g' || SHAPES[ tag ] ) ) {
					bad = 'svgTransform';
					return;
				}
				var ctx = {
					fill: c.getAttribute( 'fill' ) || inherit.fill,
					stroke: c.getAttribute( 'stroke' ) || inherit.stroke
				};
				if ( tag === 'g' ) {
					walk( c, ctx );
				} else if ( SHAPES[ tag ] ) {
					var d = shapeToPath( c ).trim();
					if ( d && PATH_RE.test( d ) && d.length <= 6000 ) {
						paths.push( d );
						if ( ctx.stroke && ctx.stroke !== 'none' ) {
							sawStroke = true;
							strokeWidth = strokeWidth || parseFloat( c.getAttribute( 'stroke-width' ) || root.getAttribute( 'stroke-width' ) ) || 0;
						}
						if ( ctx.fill !== 'none' ) {
							sawFill = true;
						}
					}
				}
			} );
		}( root, { fill: root.getAttribute( 'fill' ) || '', stroke: root.getAttribute( 'stroke' ) || '' } ) );
		if ( bad ) {
			return { error: bad };
		}
		if ( ! paths.length ) {
			return { error: 'svgEmpty' };
		}
		if ( paths.length > 12 ) {
			return { error: 'svgComplex' };
		}
		var asFill = mode === 'fill' || ( mode !== 'stroke' && sawFill && ! sawStroke );
		var big = Math.max( vb[ 2 ], vb[ 3 ] );
		return { icon: {
			stroke: strokeWidth > 0 ? Math.round( strokeWidth * 100 ) / 100 : Math.round( big / 12 * 100 ) / 100,
			paths: paths,
			vb: vb.map( function ( n ) {
				return Math.round( n * 1000 ) / 1000;
			} ),
			fill: asFill ? true : undefined
		} };
	}

	function saveCustom() {
		if ( customField ) {
			customField.value = Object.keys( custom ).length ? JSON.stringify( custom ) : '';
		}
		customList.textContent = '';
		Object.keys( custom ).forEach( function ( key ) {
			var li = document.createElement( 'li' );
			var del = document.createElement( 'button' );
			del.type = 'button';
			del.className = 'button-link';
			del.textContent = cfg.i18n.removeIcon;
			del.addEventListener( 'click', function () {
				delete custom[ key ];
				delete cfg.icons[ key ];
				saveCustom();
				rows().forEach( preview );
			} );
			li.appendChild( iconSvg( custom[ key ], '#1d2327', 28 ) );
			li.appendChild( document.createTextNode( ' ' + key.slice( 2 ) + ' ' ) );
			li.appendChild( del );
			customList.appendChild( li );
		} );
	}

	function addCustom( name, icon ) {
		var base = 'c-' + ( name.toLowerCase().replace( /[^a-z0-9]+/g, '-' ).replace( /^-+|-+$/g, '' ).slice( 0, 24 ) || 'icon' );
		var key = base;
		for ( var i = 2; custom[ key ]; i++ ) {
			key = base + '-' + i;
		}
		if ( Object.keys( custom ).length >= cfg.maxCustom ) {
			return false;
		}
		custom[ key ] = icon;
		cfg.icons[ key ] = icon;
		saveCustom();
		return true;
	}

	var svgFile = document.getElementById( 'smi-svg-file' );
	if ( svgFile ) {
		svgFile.addEventListener( 'change', function ( e ) {
			var file = e.target.files[ 0 ];
			e.target.value = '';
			if ( ! file ) {
				return;
			}
			if ( file.size > 200000 ) {
				say( cfg.i18n.svgComplex );
				return;
			}
			file.text().then( function ( text ) {
				var res = svgToIcon( text, document.getElementById( 'smi-svg-mode' ).value );
				if ( res.error ) {
					say( cfg.i18n[ res.error ] );
				} else if ( addCustom( file.name.replace( /\.svg$/i, '' ), res.icon ) ) {
					say( cfg.i18n.svgAdded );
				} else {
					say( cfg.i18n.maxCustomMsg );
				}
			} ).catch( function () {
				say( cfg.i18n.svgInvalid );
			} );
		} );
		saveCustom();
	}

	document.getElementById( 'smi-export' ).addEventListener( 'click', function () {
		var data = {
			version: 1,
			brand: document.getElementById( 'smi-brand' ).value,
			byline: document.getElementById( 'smi-byline' ).value,
			categories: current(),
			commonLayout: commonLayout(),
			customIcons: custom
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
			if ( data.customIcons && typeof data.customIcons === 'object' ) {
				Object.keys( data.customIcons ).forEach( function ( key ) {
					var ic = data.customIcons[ key ];
					if ( /^c-[a-z0-9-]{1,30}$/.test( key ) && ic && Array.isArray( ic.paths ) && ic.paths.every( function ( d ) {
						return typeof d === 'string' && PATH_RE.test( d );
					} ) && Object.keys( custom ).length < cfg.maxCustom ) {
						custom[ key ] = ic;
						cfg.icons[ key ] = ic;
					}
				} );
				saveCustom();
			}
			if ( data.commonLayout && typeof data.commonLayout === 'object' && ! Array.isArray( data.commonLayout ) ) {
				commonField.value = hasLayout( data.commonLayout ) ? JSON.stringify( data.commonLayout ) : '';
			}
			fill( data.categories.filter( function ( c ) {
				return c && typeof c === 'object';
			} ) );
			commonState();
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
	rows().forEach( function ( r ) {
		preview( r );
	} );
	commonState();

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
