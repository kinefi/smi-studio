/**
 * SMI Studio admin interface: pick a post (or fill in by hand), preview the cover and quote cards, download JPEG/PNG images.
 * Everything is drawn in the browser; nothing is sent to the server.
 */
( function () {
	'use strict';

	var cfg = window.smiStudioConfig;
	var root = document.getElementById( 'smi-studio-root' );
	var S = window.SmiStudio;
	var R = window.SmiRenderer;
	if ( ! cfg || ! root || ! S || ! R ) {
		return;
	}

	var t = function ( key, n ) {
		var s = ( cfg.i18n && cfg.i18n[ key ] ) || key;
		return n === undefined ? s : s.replace( '%d', n );
	};

	var state = {
		catIdx: 0, title: '', author: cfg.byline || '', view: { fx: 0.5, fy: 0.5, zoom: 1, mode: 'cover', h: 1350 },
		format: R.HEIGHTS[ cfg.defaultFormat ] ? cfg.defaultFormat : 'portrait',
		sizes: { title: 0, spots: [ 0, 0, 0 ] }, layout: { cover: {}, spots: [ {}, {}, {} ] }, logoVer: 0, boxes: {}, proxy: null, moveMode: false, look: {}, scale: 0, labelScale: 0,
		photo: null, photoName: '', logo: null, spots: [ '', '', '' ],
		candidates: [], tab: 0, post: null
	};
	var frameMask = null;
	var timer = 0;
	var photoToken = 0;

	/* ---------- DOM helpers ---------- */

	function el( tag, attrs, children ) {
		var node = document.createElement( tag );
		Object.keys( attrs || {} ).forEach( function ( k ) {
			if ( k === 'text' ) {
				node.textContent = attrs[ k ];
			} else if ( k.indexOf( 'on' ) === 0 ) {
				node.addEventListener( k.slice( 2 ), attrs[ k ] );
			} else if ( attrs[ k ] !== false && attrs[ k ] !== null ) {
				node.setAttribute( k, attrs[ k ] === true ? '' : attrs[ k ] );
			}
		} );
		( children || [] ).forEach( function ( c ) {
			node.appendChild( typeof c === 'string' ? document.createTextNode( c ) : c );
		} );
		return node;
	}

	function field( label, control, hint ) {
		var kids = [ el( 'span', { 'class': 'smi-label', text: label } ), control ];
		if ( hint ) {
			kids.push( el( 'span', { 'class': 'smi-hint', text: hint } ) );
		}
		return el( 'label', { 'class': 'smi-field' }, kids );
	}

	/* ---------- Layout ---------- */

	var ui = {};

	ui.search = el( 'input', { type: 'search', 'class': 'regular-text', placeholder: t( 'searchPlaceholder' ), autocomplete: 'off' } );
	ui.results = el( 'ul', { 'class': 'smi-results' } );
	ui.status = el( 'p', { 'class': 'smi-status', role: 'status' } );
	ui.cats = el( 'div', { 'class': 'smi-cats' } );
	ui.title = el( 'textarea', { rows: '3', maxlength: '300' } );
	ui.author = el( 'input', { type: 'text', 'class': 'regular-text', maxlength: '60' } );
	ui.file = el( 'input', { type: 'file', accept: 'image/*' } );
	ui.odak = el( 'div', { 'class': 'smi-odak' } );
	ui.format = el( 'select', {} );
	( cfg.formats || [] ).forEach( function ( f ) {
		ui.format.appendChild( el( 'option', { value: f.key, text: f.label } ) );
	} );
	ui.format.value = state.format;
	ui.formatHint = el( 'p', { 'class': 'smi-hint', text: t( 'storyHint' ) } );
	ui.zoom = el( 'input', { type: 'range', min: '1', max: '3', step: '0.05', value: '1' } );
	ui.photoHelp = el( 'p', { 'class': 'smi-hint', text: t( 'dragHint' ) } );
	ui.photoInfo = el( 'p', { 'class': 'smi-hint' } );
	ui.logoFile = el( 'input', { type: 'file', accept: 'image/*' } );
	ui.candidates = el( 'ol', { 'class': 'smi-candidates' } );
	ui.spots = el( 'div', { 'class': 'smi-spots' } );
	ui.tabs = el( 'div', { 'class': 'smi-tabs', role: 'tablist' } );
	ui.canvas = el( 'canvas', { 'class': 'smi-canvas' } );
	ui.note = el( 'p', { 'class': 'smi-note', role: 'status' } );
	ui.sizeRange = el( 'input', { type: 'range', min: '28', max: '96', step: '1', value: '40' } );
	ui.sizeLabel = el( 'span', { 'class': 'smi-hint' } );
	ui.sizeAuto = el( 'button', { type: 'button', 'class': 'button button-small', text: t( 'resetBtn' ) } );
	ui.scaleReset = el( 'button', { type: 'button', 'class': 'button button-small', text: t( 'resetBtn' ) } );
	ui.labelReset = el( 'button', { type: 'button', 'class': 'button button-small', text: t( 'resetBtn' ) } );
	ui.scale = el( 'input', { type: 'range', min: '60', max: '140', step: '5', value: '100' } );
	ui.scaleLabel = el( 'span', { 'class': 'smi-hint' } );
	ui.tplMsg = el( 'span', { 'class': 'smi-hint', role: 'status' } );
	ui.label = el( 'input', { type: 'range', min: '70', max: '150', step: '5', value: '100' } );
	ui.labelOut = el( 'span', { 'class': 'smi-hint' } );
	ui.saveTpl = el( 'button', { type: 'button', 'class': 'button button-small', text: t( 'saveTemplate' ) } );
	ui.moveMode = el( 'input', { type: 'checkbox' } );
	ui.resetPos = el( 'button', { type: 'button', 'class': 'button button-small', text: t( 'resetPos' ) } );
	ui.dlOne = el( 'button', { type: 'button', 'class': 'button button-primary', text: t( 'downloadThis' ) } );
	ui.dlAll = el( 'button', { type: 'button', 'class': 'button', text: t( 'downloadAll' ) } );
	ui.expFormat = el( 'select', {}, [ el( 'option', { value: 'jpeg', text: t( 'fmtJpeg' ) } ), el( 'option', { value: 'png', text: t( 'fmtPng' ) } ) ] );
	ui.expSize = el( 'select', {}, [ el( 'option', { value: '2', text: t( 'size2x' ) } ), el( 'option', { value: '1', text: t( 'size1x' ) } ) ] );
	try {
		ui.expFormat.value = window.localStorage.getItem( 'smiExportFormat' ) === 'png' ? 'png' : 'jpeg';
		ui.expSize.value = window.localStorage.getItem( 'smiExportSize' ) === '1' ? '1' : '2';
	} catch ( e ) {}
	ui.expFormat.addEventListener( 'change', function () {
		try { window.localStorage.setItem( 'smiExportFormat', ui.expFormat.value ); } catch ( e ) {}
	} );
	ui.expSize.addEventListener( 'change', function () {
		try { window.localStorage.setItem( 'smiExportSize', ui.expSize.value ); } catch ( e ) {}
	} );

	var LOOK_FIELDS = [ [ 'dim', 'lookDim', 0, 150 ], [ 'tone', 'lookTone', 0, 200 ], [ 'brightness', 'lookBrightness', 60, 140 ], [ 'contrast', 'lookContrast', 70, 150 ], [ 'saturate', 'lookSaturate', 50, 150 ] ];
	ui.look = {};
	ui.lookReset = el( 'button', { type: 'button', 'class': 'button button-small', text: t( 'lookReset' ) } );
	var lookBox = el( 'details', { 'class': 'smi-look' }, [ el( 'summary', { text: t( 'lookHeading' ) } ) ] );
	LOOK_FIELDS.forEach( function ( f ) {
		var input = el( 'input', { type: 'range', min: String( f[ 2 ] ), max: String( f[ 3 ] ), step: '1' } );
		var out = el( 'span', { 'class': 'smi-hint' } );
		ui.look[ f[ 0 ] ] = { input: input, out: out };
		lookBox.appendChild( el( 'label', { 'class': 'smi-look-row' }, [ el( 'span', { 'class': 'smi-label', text: t( f[ 1 ] ) } ), input, out ] ) );
	} );
	lookBox.appendChild( ui.lookReset );

	var left = el( 'div', { 'class': 'smi-form' }, [
		el( 'h2', { text: t( 'postHeading' ) } ),
		field( t( 'searchLabel' ), ui.search ),
		ui.results,
		ui.status,
		el( 'h2', { text: t( 'contentHeading' ) } ),
		el( 'div', { 'class': 'smi-field' }, [ el( 'span', { 'class': 'smi-label', text: t( 'category' ) } ), ui.cats ] ),
		field( t( 'title' ), ui.title ),
		field( t( 'author' ), ui.author ),
		el( 'h2', { text: t( 'photoHeading' ) } ),
		field( t( 'uploadPhoto' ), ui.file ),
		field( t( 'coverFormat' ), ui.format ),
		ui.formatHint,
		el( 'div', { 'class': 'smi-field' }, [ el( 'span', { 'class': 'smi-label', text: t( 'focus' ) } ), ui.odak ] ),
		field( t( 'zoom' ), ui.zoom ),
		ui.photoHelp,
		ui.photoInfo,
		field( t( 'logo' ), ui.logoFile, t( 'logoHint' ) ),
		el( 'h2', { text: t( 'spotHeading' ) } ),
		el( 'p', { 'class': 'smi-hint', text: t( 'spotHint' ) } ),
		ui.candidates,
		ui.spots
	] );

	var right = el( 'div', { 'class': 'smi-preview' }, [
		ui.tabs,
		el( 'div', { 'class': 'smi-canvas-wrap' }, [ ui.canvas ] ),
		lookBox,
		el( 'div', { 'class': 'smi-sizebar' }, [ el( 'span', { 'class': 'smi-label', text: t( 'textScale' ) } ), ui.scale, ui.scaleLabel, ui.scaleReset ] ),
		el( 'div', { 'class': 'smi-sizebar' }, [ el( 'span', { 'class': 'smi-label', text: t( 'labelScale' ) } ), ui.label, ui.labelOut, ui.labelReset ] ),
		el( 'div', { 'class': 'smi-sizebar' }, [ el( 'span', { 'class': 'smi-label', text: t( 'textSize' ) } ), ui.sizeRange, ui.sizeLabel, ui.sizeAuto, el( 'label', { 'class': 'smi-move' }, [ ui.moveMode, ' ' + t( 'moveElements' ) ] ), ui.resetPos ] ),
		el( 'div', { 'class': 'smi-sizebar' }, cfg.canSaveTemplate ? [ ui.saveTpl, el( 'a', { href: cfg.settingsUrl, 'class': 'button button-small', text: t( 'editTemplates' ) } ), ui.tplMsg ] : [] ),
		ui.note,
		el( 'div', { 'class': 'smi-sizebar' }, [ el( 'span', { 'class': 'smi-label', text: t( 'exportFormat' ) } ), ui.expFormat, el( 'span', { 'class': 'smi-label', text: t( 'exportSize' ) } ), ui.expSize ] ),
		el( 'div', { 'class': 'smi-actions' }, [ ui.dlOne, ui.dlAll ] )
	] );

	root.textContent = '';
	root.appendChild( el( 'div', { 'class': 'smi-layout' }, [ left, right ] ) );

	/* Category radios */
	cfg.categories.forEach( function ( cat, i ) {
		var input = el( 'input', { type: 'radio', name: 'smi-cat', value: String( i ), checked: i === 0 } );
		input.addEventListener( 'change', function () {
			state.catIdx = i;
			schedule();
			preparePhoto();
		} );
		ui.cats.appendChild( el( 'label', { 'class': 'smi-cat' }, [
			input,
			el( 'span', { 'class': 'smi-swatch', style: 'background:' + cat.color + ';border-color:' + cat.accent } ),
			cat.name
		] ) );
	} );

	/* Photo position: presets, auto, fit, zoom */
	function markActive() {
		Array.prototype.forEach.call( ui.odak.children, function ( c ) {
			var k = c.getAttribute( 'data-odak' );
			c.classList.toggle( 'is-active', k === 'contain' ? state.view.mode === 'contain' : false );
		} );
	}

	[ [ 'auto', 'focusAuto' ], [ 'center', 'focusCenter' ], [ 'top', 'focusTop' ], [ 'bottom', 'focusBottom' ], [ 'left', 'focusLeft' ], [ 'right', 'focusRight' ], [ 'contain', 'focusFit' ] ].forEach( function ( o ) {
		var b = el( 'button', { type: 'button', 'class': 'button', 'data-odak': o[ 0 ], text: t( o[ 1 ] ) } );
		b.addEventListener( 'click', function () {
			if ( o[ 0 ] === 'contain' ) {
				state.view.mode = state.view.mode === 'contain' ? 'cover' : 'contain';
				state.view.fy = 0.5;
			} else if ( o[ 0 ] === 'auto' ) {
				if ( state.photo ) {
					var f = R.autoFocus( state.photo, formatH() );
					state.view.fx = f.fx;
					state.view.fy = f.fy;
				}
				state.view.mode = 'cover';
			} else {
				state.view.fx = R.PRESETS[ o[ 0 ] ][ 0 ];
				state.view.fy = R.PRESETS[ o[ 0 ] ][ 1 ];
				state.view.mode = 'cover';
			}
			markActive();
			preparePhoto();
		} );
		ui.odak.appendChild( b );
	} );

	ui.zoom.addEventListener( 'input', function () {
		state.view.zoom = Number( ui.zoom.value );
		quickPreview();
		clearTimeout( zoomTimer );
		zoomTimer = setTimeout( preparePhoto, 250 );
	} );
	var zoomTimer = 0;

	/* Drag on the preview: an element (title, badge, brand, author row, quote text) moves; anywhere else the photo pans. */
	var drag = null;
	var COVER_ELEMENTS = [ 'title', 'badge', 'brand', 'meta' ];

	/* The template's layout is the starting point; what the user changes for this post is stored on top of it. */
	function tplLayout() {
		return S.mergeLayout( cfg.commonLayout, cfg.categories[ state.catIdx ] && cfg.categories[ state.catIdx ].layout );
	}

	function effOffsets( tab ) {
		var tpl = tplLayout();
		var base = tab === 0 ? tpl.cover : tpl.spot;
		return Object.assign( {}, base || {}, layoutFor( tab ) );
	}

	function tplSize( tab ) {
		var tpl = tplLayout();
		return Number( tab === 0 ? tpl.titleSize : tpl.textSize ) || 0;
	}

	function ownSize( tab ) {
		return tab === 0 ? state.sizes.title : ( state.sizes.spots[ activeIndices()[ tab - 1 ] ] || 0 );
	}

	function effSize( tab ) {
		return ownSize( tab ) || tplSize( tab );
	}

	/* Cover look: the template's values on top of the defaults, then this post's own changes. */
	function effLook() {
		return Object.assign( {}, R.LOOK_DEFAULTS, tplLayout().look || {}, state.look );
	}

	function effScale() {
		return state.scale || Number( tplLayout().scale ) || 100;
	}

	function formatH() {
		return R.HEIGHTS[ state.format ] || 1350;
	}

	function newView() {
		return { fx: 0.5, fy: 0.5, zoom: 1, mode: 'cover', h: formatH() };
	}

	/** Height of the canvas currently shown, in design units (the width is 1080). */
	function shownH() {
		return 1080 * ui.canvas.height / ui.canvas.width;
	}

	function effLabel() {
		return state.labelScale || Number( tplLayout().labelScale ) || 100;
	}

	function activeIndices() {
		var r = [];
		state.spots.forEach( function ( sp, i ) {
			if ( sp.replace( /\s+/g, ' ' ).trim() ) {
				r.push( i );
			}
		} );
		return r;
	}

	function layoutFor( tab ) {
		return tab === 0 ? state.layout.cover : state.layout.spots[ activeIndices()[ tab - 1 ] ] || {};
	}

	function toDesign( e ) {
		var r = ui.canvas.getBoundingClientRect();
		return { x: ( e.clientX - r.left ) / r.width * 1080, y: ( e.clientY - r.top ) / r.height * shownH() };
	}

	function hitElement( p ) {
		if ( ! state.moveMode ) {
			return null;
		}
		var keys = state.tab === 0 ? COVER_ELEMENTS : [ 'text' ];
		for ( var i = 0; i < keys.length; i++ ) {
			var b = state.boxes && state.boxes[ keys[ i ] ];
			if ( b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h ) {
				return keys[ i ];
			}
		}
		return null;
	}

	ui.canvas.addEventListener( 'pointerdown', function ( e ) {
		var p = toDesign( e );
		var key = hitElement( p );
		if ( key ) {
			var cur = effOffsets( state.tab )[ key ] || { x: 0, y: 0 };
			drag = { kind: 'el', key: key, start: p, ox: cur.x || 0, oy: cur.y || 0, box: state.boxes[ key ], tab: state.tab };
		} else if ( state.tab === 0 && state.photo ) {
			drag = { kind: 'photo', x: e.clientX, y: e.clientY, fx: state.view.fx, fy: state.view.fy };
		} else {
			return;
		}
		ui.canvas.setPointerCapture( e.pointerId );
		ui.canvas.classList.add( 'is-dragging' );
		e.preventDefault();
	} );

	ui.canvas.addEventListener( 'pointermove', function ( e ) {
		if ( ! drag ) {
			ui.canvas.style.cursor = hitElement( toDesign( e ) ) ? 'move' : ( state.tab === 0 && state.photo ? 'grab' : 'default' );
			return;
		}
		if ( drag.kind === 'el' ) {
			var p = toDesign( e );
			var b = drag.box;
			var x0 = b.x - drag.ox;
			var y0 = b.y - drag.oy;
			var nx = Math.min( 1020 - x0, Math.max( 60 - b.w - x0, drag.ox + p.x - drag.start.x ) );
			var ny = Math.min( shownH() - 60 - y0, Math.max( 60 - b.h - y0, drag.oy + p.y - drag.start.y ) );
			layoutFor( drag.tab )[ drag.key ] = { x: Math.round( nx ), y: Math.round( ny ) };
			redrawSoon();
			return;
		}
		var sw = state.photo.naturalWidth || state.photo.width;
		var sh = state.photo.naturalHeight || state.photo.height;
		var rect = ui.canvas.getBoundingClientRect();
		var dx = ( e.clientX - drag.x ) / rect.width;
		var dy = ( e.clientY - drag.y ) / rect.height;
		if ( state.view.mode === 'contain' ) {
			var fit = Math.min( 1080 / sw, formatH() / sh );
			var slack = formatH() - sh * fit;
			if ( slack > 1 ) {
				state.view.fy = Math.min( 1, Math.max( 0, drag.fy + ( dy * formatH() ) / slack ) );
			}
		} else {
			var c = R.cropRect( sw, sh, state.view );
			if ( sw > c.w ) {
				state.view.fx = Math.min( 1, Math.max( 0, drag.fx - ( dx * c.w ) / ( sw - c.w ) ) );
			}
			if ( sh > c.h ) {
				state.view.fy = Math.min( 1, Math.max( 0, drag.fy - ( dy * c.h ) / ( sh - c.h ) ) );
			}
		}
		quickPreview();
	} );

	function endDrag() {
		if ( drag ) {
			var kind = drag.kind;
			drag = null;
			ui.canvas.classList.remove( 'is-dragging' );
			if ( kind === 'photo' ) {
				preparePhoto();
			}
		}
	}
	ui.canvas.addEventListener( 'pointerup', endDrag );
	ui.canvas.addEventListener( 'pointercancel', endDrag );

	var frameBusy = false;
	function redrawSoon() {
		if ( frameBusy ) {
			return;
		}
		frameBusy = true;
		requestAnimationFrame( function () {
			frameBusy = false;
			draw();
		} );
	}

	/** Cheap preview while the photo moves: crop from a small copy of the photo, no pixel pass. */
	function quickPreview() {
		if ( ! state.photo ) {
			return;
		}
		if ( frameBusy ) {
			return;
		}
		frameBusy = true;
		requestAnimationFrame( function () {
			frameBusy = false;
			if ( state.photo ) {
				prepared = R.preparePhoto( state.proxy || state.photo, state.view, true, effLook() );
				draw();
			}
		} );
	}

	ui.moveMode.addEventListener( 'change', function () {
		state.moveMode = ui.moveMode.checked;
		ui.canvas.style.cursor = '';
	} );

	function syncFormatUi() {
		ui.formatHint.hidden = state.format !== 'story';
	}
	ui.format.addEventListener( 'change', function () {
		state.format = ui.format.value;
		state.view.h = formatH();
		syncFormatUi();
		redrawSoon();
		preparePhoto();
	} );
	syncFormatUi();

	/* Cover look sliders */
	var lookTimer = 0;
	function syncLookUi() {
		var cur = effLook();
		LOOK_FIELDS.forEach( function ( f ) {
			var u = ui.look[ f[ 0 ] ];
			if ( document.activeElement !== u.input ) {
				u.input.value = String( cur[ f[ 0 ] ] );
			}
			u.out.textContent = cur[ f[ 0 ] ] + '%';
		} );
	}
	LOOK_FIELDS.forEach( function ( f ) {
		ui.look[ f[ 0 ] ].input.addEventListener( 'input', function () {
			state.look[ f[ 0 ] ] = Number( ui.look[ f[ 0 ] ].input.value );
			if ( f[ 0 ] === 'dim' || f[ 0 ] === 'tone' ) {
				redrawSoon();
				return;
			}
			quickPreview();
			clearTimeout( lookTimer );
			lookTimer = setTimeout( preparePhoto, 250 );
		} );
	} );
	ui.lookReset.addEventListener( 'click', function () {
		state.look = {};
		redrawSoon();
		preparePhoto();
	} );

	ui.label.addEventListener( 'input', function () {
		state.labelScale = Number( ui.label.value );
		redrawSoon();
	} );
	ui.labelReset.addEventListener( 'click', function () {
		state.labelScale = 0;
		redrawSoon();
	} );
	ui.scaleReset.addEventListener( 'click', function () {
		state.scale = 0;
		redrawSoon();
	} );
	ui.scale.addEventListener( 'input', function () {
		state.scale = Number( ui.scale.value );
		redrawSoon();
	} );

	/* Save the current layout, sizes and look as the template's */
	ui.saveTpl.addEventListener( 'click', function () {
		var c = cfg.categories[ state.catIdx ];
		if ( ! c || ! window.confirm( t( 'saveTemplateConfirm' ).replace( '%s', c.name ) ) ) {
			return;
		}
		var spotTab = state.tab > 0 ? state.tab : ( activeSpots().length ? 1 : 0 );
		var layout = {
			cover: effOffsets( 0 ),
			spot: spotTab ? effOffsets( spotTab ) : ( tplLayout().spot || {} ),
			titleSize: effSize( 0 ),
			textSize: spotTab ? effSize( spotTab ) : tplSize( 1 ),
			look: effLook(),
			scale: effScale(),
			labelScale: effLabel()
		};
		ui.saveTpl.disabled = true;
		fetch( cfg.rest.ns + 'template', {
			method: 'POST',
			headers: { 'X-WP-Nonce': cfg.rest.nonce, 'Content-Type': 'application/json' },
			credentials: 'same-origin',
			body: JSON.stringify( { slug: c.slug, layout: S.diffLayout( layout, cfg.commonLayout ) } )
		} ).then( function ( r ) {
			if ( ! r.ok ) {
				throw new Error( String( r.status ) );
			}
			return r.json();
		} ).then( function ( res ) {
			c.layout = res.layout || {};
			state.layout = { cover: {}, spots: [ {}, {}, {} ] };
			state.sizes = { title: 0, spots: [ 0, 0, 0 ] };
			state.look = {};
			state.scale = 0;
			state.labelScale = 0;
			ui.tplMsg.textContent = t( 'templateSaved' );
			redrawSoon();
			preparePhoto();
		} ).catch( function () {
			ui.tplMsg.textContent = t( 'templateError' );
		} ).then( function () {
			ui.saveTpl.disabled = false;
		} );
	} );

	/* Text size and reset */
	ui.sizeRange.addEventListener( 'input', function () {
		var v = Number( ui.sizeRange.value );
		if ( state.tab === 0 ) {
			state.sizes.title = v;
		} else {
			state.sizes.spots[ activeIndices()[ state.tab - 1 ] ] = v;
		}
		redrawSoon();
	} );
	ui.sizeAuto.addEventListener( 'click', function () {
		if ( state.tab === 0 ) {
			state.sizes.title = 0;
		} else {
			state.sizes.spots[ activeIndices()[ state.tab - 1 ] ] = 0;
		}
		redrawSoon();
	} );
	ui.resetPos.addEventListener( 'click', function () {
		if ( state.tab === 0 ) {
			state.layout.cover = {};
		} else {
			state.layout.spots[ activeIndices()[ state.tab - 1 ] ] = {};
		}
		redrawSoon();
	} );

	/* Spot text areas */
	var spotAreas = [];
	var spotCounts = [];
	for ( var si = 0; si < 3; si++ ) {
		( function ( i ) {
			var area = el( 'textarea', { rows: '5', placeholder: t( 'spotPlaceholder', i + 1 ).replace( '%d', i + 1 ) } );
			var count = el( 'span', { 'class': 'smi-count' } );
			area.addEventListener( 'input', function () {
				state.spots[ i ] = area.value;
				updateCounts();
				schedule();
			} );
			spotAreas.push( area );
			spotCounts.push( count );
			ui.spots.appendChild( el( 'div', { 'class': 'smi-field' }, [ el( 'span', { 'class': 'smi-label', text: t( 'spotN' ).replace( '%d', i + 1 ) } ), area, count ] ) );
		}( si ) );
	}

	function updateCounts() {
		spotCounts.forEach( function ( c, i ) {
			var n = state.spots[ i ].trim().length;
			c.textContent = n ? t( 'chars', n ) : '';
			c.classList.toggle( 'is-bad', n > 0 && ( n < S.SPOT_MIN || n > S.SPOT_MAX ) );
		} );
	}

	function renderCandidates() {
		ui.candidates.textContent = '';
		if ( ! state.post ) {
			return;
		}
		if ( ! state.candidates.length ) {
			ui.candidates.appendChild( el( 'li', { text: t( 'noCandidates' ) } ) );
			return;
		}
		state.candidates.forEach( function ( text ) {
			var idx = state.spots.indexOf( text );
			var btn = el( 'button', { type: 'button', 'class': 'button button-small', text: idx === -1 ? t( 'useSpot' ) : t( 'removeSpot' ) } );
			btn.addEventListener( 'click', function () {
				var at = state.spots.indexOf( text );
				if ( at !== -1 ) {
					state.spots[ at ] = '';
				} else {
					var free = state.spots.findIndex( function ( s ) {
						return ! s.trim();
					} );
					if ( free === -1 ) {
						ui.status.textContent = t( 'spotsFull' );
						return;
					}
					state.spots[ free ] = text;
				}
				syncSpots();
				schedule();
			} );
			ui.candidates.appendChild( el( 'li', {}, [
				el( 'span', { 'class': 'smi-count', text: t( 'chars', text.length ) } ),
				' ',
				btn,
				el( 'blockquote', { text: text } )
			] ) );
		} );
	}

	function syncSpots() {
		spotAreas.forEach( function ( a, i ) {
			a.value = state.spots[ i ];
		} );
		updateCounts();
		renderCandidates();
	}

	/* ---------- Data loading ---------- */

	function rest( path ) {
		return fetch( cfg.rest.root + path, { headers: { 'X-WP-Nonce': cfg.rest.nonce }, credentials: 'same-origin' } ).then( function ( r ) {
			if ( ! r.ok ) {
				throw new Error( String( r.status ) );
			}
			return r.json();
		} );
	}

	function fmtDate( iso ) {
		try {
			return new Date( iso ).toLocaleDateString( document.documentElement.lang || undefined );
		} catch ( err ) {
			return '';
		}
	}

	function showPosts( posts, q ) {
		ui.results.textContent = '';
		var id = /^#?(\d{1,10})$/.exec( q || '' );
		if ( id ) {
			var ob = el( 'button', { type: 'button', 'class': 'button-link', text: t( 'openId' ).replace( '%d', id[ 1 ] ) } );
			ob.addEventListener( 'click', function () {
				ui.results.textContent = '';
				loadPost( Number( id[ 1 ] ) );
			} );
			ui.results.appendChild( el( 'li', {}, [ ob ] ) );
		}
		if ( ! posts.length && ! id ) {
			ui.results.appendChild( el( 'li', { text: t( 'noResults' ) } ) );
		}
		posts.forEach( function ( p ) {
			var title = ( p.title && ( p.title.raw || p.title.rendered ) ) || ( '#' + p.id );
			var b = el( 'button', { type: 'button', 'class': 'button-link', text: title } );
			b.addEventListener( 'click', function () {
				ui.results.textContent = '';
				loadPost( p.id );
			} );
			var meta = fmtDate( p.date ) + ( p.status && p.status !== 'publish' ? ' · ' + ( cfg.i18n[ 'status_' + p.status ] || p.status ) : '' );
			ui.results.appendChild( el( 'li', {}, [ b, ' ', el( 'span', { 'class': 'smi-meta', text: meta } ) ] ) );
		} );
	}

	function listPosts( q ) {
		var url = 'posts?context=edit&status=any&per_page=10&_fields=id,title,date,status&orderby=date&order=desc';
		if ( q ) {
			url += '&search=' + encodeURIComponent( q );
		}
		rest( url ).then( function ( posts ) {
			showPosts( posts, q );
		} ).catch( function () {
			ui.status.textContent = t( 'searchError' );
		} );
	}

	var searchTimer = 0;
	ui.search.addEventListener( 'focus', function () {
		if ( ! ui.search.value.trim() && ! ui.results.children.length ) {
			listPosts( '' );
		}
	} );
	ui.search.addEventListener( 'input', function () {
		clearTimeout( searchTimer );
		var q = ui.search.value.trim();
		searchTimer = setTimeout( function () {
			if ( ! q ) {
				listPosts( '' );
			} else if ( q.length >= 2 || /^\d+$/.test( q ) ) {
				listPosts( q );
			} else {
				ui.results.textContent = '';
			}
		}, 300 );
	} );

	function paragraphsOf( html ) {
		var doc = new DOMParser().parseFromString( html, 'text/html' );
		return Array.prototype.filter.call( doc.querySelectorAll( 'p' ), function ( p ) {
			return ! p.closest( 'figcaption' );
		} ).map( function ( p ) {
			return p.textContent.replace( /\s+/g, ' ' ).trim();
		} ).filter( Boolean );
	}

	function loadPost( id ) {
		ui.status.textContent = t( 'loadingPost' );
		rest( 'posts/' + id + '?context=edit&_embed=1' ).then( function ( p ) {
			return fetch( cfg.rest.ns + 'authors/' + id, { headers: { 'X-WP-Nonce': cfg.rest.nonce }, credentials: 'same-origin' } ).then( function ( r ) {
				return r.ok ? r.json() : null;
			} ).catch( function () {
				return null;
			} ).then( function ( a ) {
				p.smiAuthors = ( a && a.names ) || [];
				return p;
			} );
		} ).then( function ( p ) {
			var emb = p._embedded || {};
			var cats = ( emb[ 'wp:term' ] && emb[ 'wp:term' ][ 0 ] ) || [];
			var media = emb[ 'wp:featuredmedia' ] && emb[ 'wp:featuredmedia' ][ 0 ];
			state.post = p.id;
			state.title = ( p.title && ( p.title.raw || p.title.rendered ) ) || '';
			state.author = p.smiAuthors.join( ', ' ) || ( emb.author && emb.author[ 0 ] && emb.author[ 0 ].name ) || cfg.byline;
			state.catIdx = S.matchCategory( cats.map( function ( c ) {
				return c.name;
			} ), cfg.categories );
			state.candidates = S.extractSpots( paragraphsOf( ( p.content && p.content.rendered ) || '' ) );
			state.spots = [ '', '', '' ];
			state.sizes = { title: 0, spots: [ 0, 0, 0 ] };
			state.look = {};
			state.scale = 0;
			state.labelScale = 0;
			state.layout = { cover: {}, spots: [ {}, {}, {} ] };
			ui.title.value = state.title;
			ui.author.value = state.author;
			Array.prototype.forEach.call( ui.cats.querySelectorAll( 'input' ), function ( r, i ) {
				r.checked = i === state.catIdx;
			} );
			syncSpots();
			ui.status.textContent = t( 'postLoaded' );
			if ( media && media.source_url ) {
				setPhoto( R.loadImage( media.source_url, true ), t( 'postPhoto' ) ).catch( function () {
					ui.status.textContent = t( 'photoCors' );
				} );
			} else {
				ui.status.textContent = t( 'postLoaded' ) + ' ' + t( 'noFeatured' );
			}
			schedule();
		} ).catch( function () {
			ui.status.textContent = t( 'postError' );
		} );
	}

	function setPhoto( promise, name ) {
		return promise.then( function ( img ) {
			state.photo = img;
			state.photoName = name;
			state.proxy = makeProxy( img );
			state.view = newView();
			ui.zoom.value = '1';
			markActive();
			try {
				var af = R.autoFocus( img, formatH() );
				state.view.fx = af.fx;
				state.view.fy = af.fy;
			} catch ( err ) {
				/* tainted canvas etc.: keep the centre */
			}
			return preparePhoto();
		} );
	}

	var prepared = null;

	/** A small copy of the photo for the cheap preview while it is being dragged. */
	function makeProxy( img ) {
		var sw = img.naturalWidth || img.width;
		var sh = img.naturalHeight || img.height;
		var k = Math.min( 1, 1100 / Math.max( sw, sh ) );
		if ( k >= 1 ) {
			return null;
		}
		var c = document.createElement( 'canvas' );
		c.width = Math.max( 1, Math.round( sw * k ) );
		c.height = Math.max( 1, Math.round( sh * k ) );
		var x = c.getContext( '2d' );
		x.imageSmoothingQuality = 'high';
		x.drawImage( img, 0, 0, c.width, c.height );
		return c;
	}

	function preparePhoto() {
		if ( ! state.photo ) {
			prepared = null;
			schedule();
			return Promise.resolve();
		}
		var token = ++photoToken;
		ui.photoInfo.textContent = t( 'preparing' );
		return new Promise( function ( resolve ) {
			setTimeout( function () {
				var res = R.preparePhoto( state.photo, state.view, false, effLook() );
				if ( token !== photoToken ) {
					return resolve();
				}
				prepared = res;
				ui.photoInfo.textContent = state.photoName + ' · ' + res.srcWidth + '×' + res.srcHeight + ' px' + ( res.lowRes ? ' · ' + t( 'lowRes' ) : '' );
				ui.photoInfo.classList.toggle( 'is-bad', res.lowRes );
				schedule();
				resolve();
			}, 30 );
		} );
	}

	ui.file.addEventListener( 'change', function () {
		var f = ui.file.files[ 0 ];
		if ( f ) {
			setPhoto( R.loadImage( URL.createObjectURL( f ), false ), f.name ).catch( function () {
				ui.photoInfo.textContent = t( 'photoError' );
			} );
		}
	} );

	ui.logoFile.addEventListener( 'change', function () {
		var f = ui.logoFile.files[ 0 ];
		if ( ! f ) {
			state.logoOverride = false;
			state.logo = null;
			state.logoVer++;
			schedule();
			return;
		}
		R.loadImage( URL.createObjectURL( f ), false ).then( function ( img ) {
			state.logoOverride = true;
			state.logo = img;
			state.logoVer++;
			schedule();
		} );
	} );

	ui.title.addEventListener( 'input', function () {
		state.title = ui.title.value;
		schedule();
	} );
	ui.author.addEventListener( 'input', function () {
		state.author = ui.author.value;
		schedule();
	} );

	/* ---------- Drawing ---------- */

	function activeSpots() {
		return state.spots.map( function ( s ) {
			return s.replace( /\s+/g, ' ' ).trim();
		} ).filter( Boolean );
	}

	function data( kind, index, total ) {
		var base = {
			category: cfg.categories[ state.catIdx ],
			icons: cfg.icons,
			title: state.title.replace( /\s+/g, ' ' ).trim() || t( 'untitled' ),
			author: state.author.trim() || cfg.byline,
			brand: cfg.brand,
			logo: state.logo,
			page: index + 1,
			total: total
		};
		if ( kind === 'cover' ) {
			base.photo = prepared ? prepared.canvas : null;
			base.offsets = effOffsets( 0 );
			base.titleSize = effSize( 0 );
			base.sizeScale = effScale();
			base.labelScale = effLabel();
			base.height = formatH();
			base.look = effLook();
		} else {
			var si = activeIndices()[ index - 1 ];
			base.offsets = effOffsets( index );
			base.textSize = effSize( index );
			base.sizeScale = effScale();
			base.spot = activeSpots()[ index - 1 ];
			base.shortTitle = S.shortenTitle( base.title );
			base.frameMask = frameMask;
		}
		return base;
	}

	function drawInto( canvas, index, scale ) {
		var total = 1 + activeSpots().length;
		var d = data( index === 0 ? 'cover' : 'spot', index, total );
		if ( scale ) {
			d.scale = scale;
		}
		return index === 0 ? R.renderCover( canvas, d ) : R.renderSpot( canvas, d );
	}

	/* The cover's overlay (everything above the photo) is drawn once per change; moving the photo only recomposes. */
	var overlay = { key: '', canvas: document.createElement( 'canvas' ), res: null };

	function drawCover() {
		var key = JSON.stringify( [ state.catIdx, state.title, state.author, effSize( 0 ), effOffsets( 0 ), activeSpots().length, state.logoVer, effLook().dim, effLook().tone, effScale(), effLabel(), state.format ] );
		if ( overlay.key !== key ) {
			var d = data( 'cover', 0, 1 + activeSpots().length );
			d.layer = 'overlay';
			d.scale = 1;
			d.photo = null;
			overlay.res = R.renderCover( overlay.canvas, d );
			overlay.key = key;
		}
		R.composeCover( ui.canvas, prepared ? prepared.canvas : null, overlay.canvas );
		return overlay.res;
	}

	function syncSizeUi( res ) {
		var cover = state.tab === 0;
		var cur = ownSize( state.tab );
		var fromTpl = ! cur && tplSize( state.tab );
		var shown = Math.round( cover ? res.titleSize : res.textSize );
		ui.sizeRange.min = cover ? '28' : '20';
		ui.sizeRange.max = cover ? '96' : '64';
		ui.sizeRange.value = String( shown );
		ui.sizeLabel.textContent = cur ? cur + ' px' : ( fromTpl ? t( 'fromTemplate' ) : t( 'focusAuto' ) ) + ' (' + shown + ' px)';
	}

	function renderTabs() {
		var n = activeSpots().length;
		if ( state.tab > n ) {
			state.tab = 0;
		}
		ui.tabs.textContent = '';
		for ( var i = 0; i <= n; i++ ) {
			( function ( k ) {
				var b = el( 'button', { type: 'button', role: 'tab', 'class': 'button' + ( k === state.tab ? ' is-active' : '' ), text: k === 0 ? t( 'tabCover' ) : t( 'tabSpot' ).replace( '%d', k ) } );
				b.addEventListener( 'click', function () {
					state.tab = k;
					schedule();
				} );
				ui.tabs.appendChild( b );
			}( i ) );
		}
	}

	function draw() {
		renderTabs();
		var notes = [];
		var res = state.tab === 0 ? drawCover() : drawInto( ui.canvas, state.tab, 1 );
		state.boxes = ( res && res.boxes ) || {};
		syncLookUi();
		ui.scale.value = String( effScale() );
		ui.scaleLabel.textContent = effScale() + '%';
		ui.label.value = String( effLabel() );
		ui.labelOut.textContent = effLabel() + '%';
		if ( res ) {
			syncSizeUi( res );
		}
		if ( res && res.overflow ) {
			notes.push( t( 'overflow' ) );
		}
		if ( state.tab === 0 && ! prepared ) {
			notes.push( t( 'noPhoto' ) );
		}
		ui.note.textContent = notes.join( ' ' );
	}

	function schedule() {
		clearTimeout( timer );
		timer = setTimeout( function () {
			R.ensureFonts( state.title + ' ' + state.spots.join( ' ' ) + ' ' + state.author + ' ' + cfg.brand ).then( function () {
				overlay.key = '';
				draw();
			} );
		}, 120 );
	}

	/* ---------- Download ---------- */

	function fileName( index ) {
		var base = S.slugify( state.title || 'gorsel', 60 );
		var num = ( index < 9 ? '0' : '' ) + ( index + 1 );
		return base + '-' + num + ( index === 0 ? '_kapak' : '_spot' ) + ( ui.expFormat.value === 'png' ? '.png' : '.jpg' );
	}

	/** Encodes the drawn canvas as JPEG (quality 0.9, white behind) or PNG, optionally at half size. */
	function encode( canvas, done ) {
		var jpeg = ui.expFormat.value !== 'png';
		var out = canvas;
		if ( jpeg || ui.expSize.value === '1' ) {
			var k = ui.expSize.value === '1' ? 0.5 : 1;
			out = document.createElement( 'canvas' );
			out.width = Math.round( canvas.width * k );
			out.height = Math.round( canvas.height * k );
			var x = out.getContext( '2d' );
			x.imageSmoothingQuality = 'high';
			if ( jpeg ) {
				x.fillStyle = '#ffffff';
				x.fillRect( 0, 0, out.width, out.height );
			}
			x.drawImage( canvas, 0, 0, out.width, out.height );
		}
		out.toBlob( done, jpeg ? 'image/jpeg' : 'image/png', 0.9 );
	}

	function save( index ) {
		var canvas = document.createElement( 'canvas' );
		return R.ensureFonts( state.title + ' ' + state.spots.join( ' ' ) ).then( function () {
			drawInto( canvas, index );
			return new Promise( function ( resolve, reject ) {
				encode( canvas, function ( blob ) {
					if ( ! blob ) {
						return reject( new Error( 'blob' ) );
					}
					var url = URL.createObjectURL( blob );
					var a = el( 'a', { href: url, download: fileName( index ) } );
					document.body.appendChild( a );
					a.click();
					a.remove();
					setTimeout( function () {
						URL.revokeObjectURL( url );
					}, 4000 );
					resolve();
				} );
			} );
		} ).catch( function () {
			ui.note.textContent = t( 'saveError' );
		} );
	}

	ui.dlOne.addEventListener( 'click', function () {
		save( state.tab );
	} );

	function renderBlob( index ) {
		var canvas = document.createElement( 'canvas' );
		return R.ensureFonts( state.title + ' ' + state.spots.join( ' ' ) + ' ' + state.author ).then( function () {
			drawInto( canvas, index );
			return new Promise( function ( resolve, reject ) {
				encode( canvas, function ( blob ) {
					return blob ? resolve( blob ) : reject( new Error( 'blob' ) );
				} );
			} );
		} );
	}

	ui.dlAll.addEventListener( 'click', function () {
		var n = 1 + activeSpots().length;
		var files = [];
		var chain = Promise.resolve();
		ui.dlAll.disabled = true;
		ui.note.textContent = t( 'zipping' );
		for ( var i = 0; i < n; i++ ) {
			( function ( k ) {
				chain = chain.then( function () {
					return renderBlob( k );
				} ).then( function ( blob ) {
					return blob.arrayBuffer();
				} ).then( function ( buf ) {
					files.push( { name: fileName( k ).replace( /^.*?-(\d\d_)/, '$1' ), data: new Uint8Array( buf ) } );
				} );
			}( i ) );
		}
		chain.then( function () {
			var zip = new Blob( [ window.SmiZip.createZip( files, new Date() ) ], { type: 'application/zip' } );
			var url = URL.createObjectURL( zip );
			var a = el( 'a', { href: url, download: S.slugify( state.title || 'gorsel', 60 ) + '.zip' } );
			document.body.appendChild( a );
			a.click();
			a.remove();
			setTimeout( function () {
				URL.revokeObjectURL( url );
			}, 4000 );
			ui.note.textContent = '';
		} ).catch( function () {
			ui.note.textContent = t( 'zipError' );
		} ).then( function () {
			ui.dlAll.disabled = false;
		} );
	} );

	/* ---------- Start ---------- */

	ui.author.value = state.author;
	R.loadImage( cfg.urls.mask, false ).then( function ( img ) {
		frameMask = img;
		schedule();
	} ).catch( function () {
		schedule();
	} );
	if ( cfg.logoUrl ) {
		R.loadImage( cfg.logoUrl, true ).then( function ( img ) {
			if ( ! state.logoOverride ) {
				state.logo = img;
				state.logoVer++;
				schedule();
			}
		} ).catch( function () {} );
	}
	syncSpots();
	schedule();

	if ( cfg.initialPost ) {
		loadPost( cfg.initialPost );
	}
}() );
