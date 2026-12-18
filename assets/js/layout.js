/**
 * Layout editor for a category template (settings page): a live sample of the cover and a quote card where
 * the title, badge, brand, author row and quote text can be dragged, plus the starting text sizes.
 * It only edits the template's layout object; saving happens with the settings form.
 */
( function () {
	'use strict';

	var cfg = window.smiSettingsConfig;
	var R = window.SmiRenderer;
	if ( ! cfg || ! R ) {
		return;
	}
	var t = function ( key ) {
		return ( cfg.i18n && cfg.i18n[ key ] ) || key;
	};

	var SAMPLE_TITLE = 'Örnek başlık: kapakta iki ya da üç satıra yayılan bir yazı başlığı nasıl görünür?';
	var SAMPLE_SPOT = 'Bu, alıntı kartının nasıl görüneceğini göstermek için yazılmış örnek bir metindir. Gerçek kartlarda yazının kendi cümleleri kullanılır; burada yalnızca metnin kartın neresinde duracağını ve ne kadar büyük olacağını ayarlıyorsunuz. Yerleşim, bu kategorideki bütün yazılar için başlangıç noktası olur.';

	var logoPromise = null;
	var maskPromise = null;

	function el( tag, cls, text ) {
		var n = document.createElement( tag );
		if ( cls ) {
			n.className = cls;
		}
		if ( text ) {
			n.textContent = text;
		}
		return n;
	}

	function deriveTint( hex ) {
		var h = String( hex || '' ).replace( '#', '' );
		if ( h.length === 3 ) {
			h = h[ 0 ] + h[ 0 ] + h[ 1 ] + h[ 1 ] + h[ 2 ] + h[ 2 ];
		}
		var c = [ 0, 2, 4 ].map( function ( i ) {
			return Math.round( parseInt( h.substr( i, 2 ), 16 ) * 0.25 ) || 0;
		} );
		return c.join( ',' ) + ',0.46';
	}

	function samplePhoto( color ) {
		var c = document.createElement( 'canvas' );
		c.width = 540;
		c.height = 675;
		var x = c.getContext( '2d' );
		var g = x.createLinearGradient( 0, 0, 540, 675 );
		g.addColorStop( 0, '#8a8f96' );
		g.addColorStop( 1, color || '#444' );
		x.fillStyle = g;
		x.fillRect( 0, 0, 540, 675 );
		x.fillStyle = 'rgba(255,255,255,0.18)';
		x.beginPath();
		x.arc( 360, 230, 120, 0, Math.PI * 2 );
		x.fill();
		return c;
	}

	var LOOK = [ [ 'dim', 'lookDim', 0, 150 ], [ 'tone', 'lookTone', 0, 200 ], [ 'brightness', 'lookBrightness', 60, 140 ], [ 'contrast', 'lookContrast', 70, 150 ], [ 'saturate', 'lookSaturate', 50, 150 ] ];

	function clean( layout ) {
		var out = { cover: {}, spot: {} };
		[ [ 'cover', [ 'title', 'badge', 'brand', 'meta' ] ], [ 'spot', [ 'text' ] ] ].forEach( function ( g ) {
			g[ 1 ].forEach( function ( k ) {
				var p = layout[ g[ 0 ] ] && layout[ g[ 0 ] ][ k ];
				if ( p && ( p.x || p.y ) ) {
					out[ g[ 0 ] ][ k ] = { x: Math.round( p.x || 0 ), y: Math.round( p.y || 0 ) };
				}
			} );
		} );
		LOOK.forEach( function ( f ) {
			var v = layout.look && Number( layout.look[ f[ 0 ] ] );
			if ( v >= f[ 2 ] && v <= f[ 3 ] && Math.round( v ) !== R.LOOK_DEFAULTS[ f[ 0 ] ] ) {
				out.look = out.look || {};
				out.look[ f[ 0 ] ] = Math.round( v );
			}
		} );
		if ( layout.scale >= 60 && layout.scale <= 140 && Math.round( layout.scale ) !== 100 ) {
			out.scale = Math.round( layout.scale );
		}
		if ( layout.labelScale >= 70 && layout.labelScale <= 150 && Math.round( layout.labelScale ) !== 100 ) {
			out.labelScale = Math.round( layout.labelScale );
		}
		if ( layout.titleSize > 0 ) {
			out.titleSize = Math.round( layout.titleSize );
		}
		if ( layout.textSize > 0 ) {
			out.textSize = Math.round( layout.textSize );
		}
		return out;
	}

	/**
	 * @param {Object}   cat   { name, color, accent, tint, icon, layout }
	 * @param {Function} done  Called with the new layout object when the user saves.
	 */
	function open( cat, done ) {
		var layout = clean( cat.layout || {} );
		var tab = 0;
		var boxes = {};
		var drag = null;
		var category = { name: cat.name, color: cat.color, accent: cat.accent, tint: cat.tint || deriveTint( cat.color ), icon: cat.icon, slug: '' };

		var canvas = el( 'canvas', 'smi-canvas' );
		var tabCover = el( 'button', 'button is-active', t( 'tabCover' ) );
		var tabSpot = el( 'button', 'button', t( 'tabSpotCard' ) );
		tabCover.type = tabSpot.type = 'button';
		var range = el( 'input' );
		range.type = 'range';
		range.step = '1';
		var rangeLabel = el( 'span', 'smi-hint' );
		var auto = el( 'button', 'button button-small', t( 'resetBtn' ) );
		var scaleReset = el( 'button', 'button button-small', t( 'resetBtn' ) );
		var labelReset = el( 'button', 'button button-small', t( 'resetBtn' ) );
		scaleReset.type = labelReset.type = 'button';
		var reset = el( 'button', 'button button-small', t( 'resetPos' ) );
		var save = el( 'button', 'button button-primary', t( 'saveLayout' ) );
		var cancel = el( 'button', 'button', t( 'cancel' ) );
		auto.type = reset.type = save.type = cancel.type = 'button';

		var lookBox = el( 'div', 'smi-look' );
		var lookInputs = {};
		LOOK.forEach( function ( f ) {
			var row = el( 'label', 'smi-look-row' );
			var input = el( 'input' );
			input.type = 'range';
			input.min = String( f[ 2 ] );
			input.max = String( f[ 3 ] );
			var out = el( 'span', 'smi-hint' );
			lookInputs[ f[ 0 ] ] = { input: input, out: out };
			[ el( 'span', 'smi-label', t( f[ 1 ] ) ), input, out ].forEach( function ( n ) {
				row.appendChild( n );
			} );
			lookBox.appendChild( row );
			input.addEventListener( 'input', function () {
				layout.look = layout.look || {};
				layout.look[ f[ 0 ] ] = Number( input.value );
				redraw();
			} );
		} );
		var scaleRange = el( 'input' );
		scaleRange.type = 'range';
		scaleRange.min = '60';
		scaleRange.max = '140';
		scaleRange.step = '5';
		var scaleLabel = el( 'span', 'smi-hint' );
		var scaleRow = el( 'div', 'smi-sizebar' );
		[ el( 'span', 'smi-label', t( 'textScale' ) ), scaleRange, scaleLabel, scaleReset ].forEach( function ( n ) {
			scaleRow.appendChild( n );
		} );
		scaleRange.addEventListener( 'input', function () {
			layout.scale = Number( scaleRange.value );
			redraw();
		} );
		scaleReset.addEventListener( 'click', function () {
			delete layout.scale;
			redraw();
		} );
		var labelRange = el( 'input' );
		labelRange.type = 'range';
		labelRange.min = '70';
		labelRange.max = '150';
		labelRange.step = '5';
		var labelOut = el( 'span', 'smi-hint' );
		var labelRow = el( 'div', 'smi-sizebar' );
		[ el( 'span', 'smi-label', t( 'labelScale' ) ), labelRange, labelOut, labelReset ].forEach( function ( n ) {
			labelRow.appendChild( n );
		} );
		labelRange.addEventListener( 'input', function () {
			layout.labelScale = Number( labelRange.value );
			redraw();
		} );
		labelReset.addEventListener( 'click', function () {
			delete layout.labelScale;
			redraw();
		} );
		var bar = el( 'div', 'smi-sizebar' );
		[ el( 'span', 'smi-label', t( 'textSize' ) ), range, rangeLabel, auto, reset ].forEach( function ( n ) {
			bar.appendChild( n );
		} );
		var tabs = el( 'div', 'smi-tabs' );
		tabs.appendChild( tabCover );
		tabs.appendChild( tabSpot );
		var foot = el( 'div', 'smi-actions' );
		foot.appendChild( save );
		foot.appendChild( cancel );
		var box = el( 'div', 'smi-picker-box smi-layout-box' );
		box.setAttribute( 'role', 'dialog' );
		box.setAttribute( 'aria-label', t( 'editLayout' ) );
		[ el( 'p', 'smi-hint', t( 'layoutHint' ) ), tabs, canvas, scaleRow, labelRow, bar, lookBox, foot ].forEach( function ( n ) {
			box.appendChild( n );
		} );
		var overlay = el( 'div', 'smi-picker' );
		overlay.appendChild( box );
		document.body.appendChild( overlay );
		canvas.style.touchAction = 'none';

		function close() {
			overlay.remove();
			document.removeEventListener( 'keydown', onKey );
		}
		function onKey( e ) {
			if ( e.key === 'Escape' ) {
				close();
			}
		}
		document.addEventListener( 'keydown', onKey );

		var logo = null;
		var mask = null;
		var basePhoto = samplePhoto( cat.color );

		function common() {
			return { category: category, icons: cfg.icons, brand: cfg.brand, author: cfg.byline || cfg.brand, logo: logo, scale: 1, total: 3 };
		}

		function draw() {
			var d = common();
			var res;
			if ( tab === 0 ) {
				d.title = SAMPLE_TITLE;
				d.photo = R.preparePhoto( basePhoto, { fx: 0.5, fy: 0.5 }, true, layout.look ).canvas;
				d.look = layout.look;
				d.page = 1;
				d.offsets = layout.cover;
				d.titleSize = layout.titleSize || 0;
				d.labelScale = layout.labelScale || 100;
				d.sizeScale = layout.scale || 100;
				res = R.renderCover( canvas, d );
			} else {
				d.spot = SAMPLE_SPOT;
				d.shortTitle = SAMPLE_TITLE;
				d.frameMask = mask;
				d.page = 2;
				d.offsets = layout.spot;
				d.textSize = layout.textSize || 0;
				d.sizeScale = layout.scale || 100;
				res = R.renderSpot( canvas, d );
			}
			boxes = res.boxes || {};
			lookBox.hidden = tab !== 0;
			labelRow.hidden = tab !== 0;
			labelRange.value = String( layout.labelScale || 100 );
			labelOut.textContent = ( layout.labelScale || 100 ) + '%';
			scaleRange.value = String( layout.scale || 100 );
			scaleLabel.textContent = ( layout.scale || 100 ) + '%';
			var lk = R.normLook( layout.look );
			LOOK.forEach( function ( f ) {
				lookInputs[ f[ 0 ] ].input.value = String( lk[ f[ 0 ] ] );
				lookInputs[ f[ 0 ] ].out.textContent = lk[ f[ 0 ] ] + '%';
			} );
			var own = tab === 0 ? layout.titleSize : layout.textSize;
			var shown = Math.round( tab === 0 ? res.titleSize : res.textSize );
			range.min = tab === 0 ? '28' : '20';
			range.max = tab === 0 ? '96' : '64';
			range.value = String( shown );
			rangeLabel.textContent = own ? own + ' px' : t( 'focusAuto' ) + ' (' + shown + ' px)';
		}

		var pending = false;
		function redraw() {
			if ( pending ) {
				return;
			}
			pending = true;
			requestAnimationFrame( function () {
				pending = false;
				draw();
			} );
		}

		function point( e ) {
			var r = canvas.getBoundingClientRect();
			return { x: ( e.clientX - r.left ) / r.width * 1080, y: ( e.clientY - r.top ) / r.height * 1350 };
		}
		function keys() {
			return tab === 0 ? [ 'title', 'badge', 'brand', 'meta' ] : [ 'text' ];
		}
		function group() {
			return tab === 0 ? layout.cover : layout.spot;
		}
		function hit( p ) {
			var ks = keys();
			for ( var i = 0; i < ks.length; i++ ) {
				var b = boxes[ ks[ i ] ];
				if ( b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h ) {
					return ks[ i ];
				}
			}
			return null;
		}

		canvas.addEventListener( 'pointerdown', function ( e ) {
			var p = point( e );
			var k = hit( p );
			if ( ! k ) {
				return;
			}
			var cur = group()[ k ] || { x: 0, y: 0 };
			drag = { k: k, p: p, ox: cur.x || 0, oy: cur.y || 0, box: boxes[ k ] };
			canvas.setPointerCapture( e.pointerId );
			e.preventDefault();
		} );
		canvas.addEventListener( 'pointermove', function ( e ) {
			var p = point( e );
			if ( ! drag ) {
				canvas.style.cursor = hit( p ) ? 'move' : 'default';
				return;
			}
			var b = drag.box;
			var x0 = b.x - drag.ox;
			var y0 = b.y - drag.oy;
			group()[ drag.k ] = {
				x: Math.round( Math.min( 1020 - x0, Math.max( 60 - b.w - x0, drag.ox + p.x - drag.p.x ) ) ),
				y: Math.round( Math.min( 1290 - y0, Math.max( 60 - b.h - y0, drag.oy + p.y - drag.p.y ) ) )
			};
			redraw();
		} );
		var end = function () {
			drag = null;
		};
		canvas.addEventListener( 'pointerup', end );
		canvas.addEventListener( 'pointercancel', end );

		function setTab( n ) {
			tab = n;
			tabCover.classList.toggle( 'is-active', n === 0 );
			tabSpot.classList.toggle( 'is-active', n === 1 );
			draw();
		}
		tabCover.addEventListener( 'click', function () {
			setTab( 0 );
		} );
		tabSpot.addEventListener( 'click', function () {
			setTab( 1 );
		} );
		range.addEventListener( 'input', function () {
			layout[ tab === 0 ? 'titleSize' : 'textSize' ] = Number( range.value );
			redraw();
		} );
		auto.addEventListener( 'click', function () {
			delete layout[ tab === 0 ? 'titleSize' : 'textSize' ];
			redraw();
		} );
		reset.addEventListener( 'click', function () {
			if ( tab === 0 ) {
				layout.cover = {};
				delete layout.look;
			} else {
				layout.spot = {};
			}
			redraw();
		} );
		save.addEventListener( 'click', function () {
			done( clean( layout ) );
			close();
		} );
		cancel.addEventListener( 'click', close );
		overlay.addEventListener( 'click', function ( e ) {
			if ( e.target === overlay ) {
				close();
			}
		} );

		maskPromise = maskPromise || R.loadImage( cfg.maskUrl, false ).catch( function () {
			return null;
		} );
		if ( cfg.logoUrl && ! logoPromise ) {
			logoPromise = R.loadImage( cfg.logoUrl, true ).catch( function () {
				return null;
			} );
		}
		Promise.all( [ maskPromise, logoPromise || Promise.resolve( null ), R.ensureFonts( SAMPLE_TITLE + ' ' + SAMPLE_SPOT + ' ' + cat.name + ' ' + cfg.brand + ' ' + cfg.byline ) ] ).then( function ( r ) {
			mask = r[ 0 ];
			logo = r[ 1 ];
			draw();
		} );
	}

	window.SmiLayoutEditor = { open: open, clean: clean };
}() );
