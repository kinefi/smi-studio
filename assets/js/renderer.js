/**
 * SMI Studio renderer: draws the cover and quote cards on a canvas (1080x1350 design units, 2x = 2160x2700 px).
 * Text layout helpers are pure and testable in Node; the draw functions need a browser canvas.
 */
( function ( root, factory ) {
	'use strict';
	if ( typeof module === 'object' && module.exports ) {
		module.exports = factory();
	} else {
		root.SmiRenderer = factory();
	}
}( typeof self !== 'undefined' ? self : this, function () {
	'use strict';

	var W = 1080;
	var H = 1350;
	var HEIGHTS = { portrait: 1350, square: 1080, story: 1920 };

	/** Design height of a cover: only the known formats (1080, 1350 or 1920) are accepted. */
	function coverHeight( h ) {
		h = Number( h );
		return h === 1080 || h === 1920 ? h : 1350;
	}
	var SCALE = 2;
	var PAPER = '#D7D7C9';
	var CAT_TEXT = '#F3EFE0';
	var FONT = {
		serif: 'Lora, Georgia, Cambria, serif',
		sans: 'Inter, "Segoe UI", system-ui, sans-serif',
		display: 'Oswald, Inter, "Segoe UI", sans-serif'
	};
	var frameCache = { mask: null, canvas: null, color: '' };

	/* ---------- Text layout (pure) ---------- */

	function normalize( text ) {
		return String( text ).replace( /[ \t\r\n\f]+/g, ' ' ).trim();
	}

	/** Words split further after a hyphen or dash that is followed by a letter (a line-break opportunity). */
	function pieces( text ) {
		var out = [];
		normalize( text ).split( ' ' ).forEach( function ( word ) {
			if ( ! word ) {
				return;
			}
			var parts = word.replace( /([-–—])(?=[^\s\-–—\d])/g, '$1\u0001' ).split( '\u0001' );
			parts.forEach( function ( part, i ) {
				out.push( { t: part, sp: i === parts.length - 1 } );
			} );
		} );
		return out;
	}

	/** Greedy line breaking; a word wider than the line is broken by characters (overflow-wrap: break-word). */
	function wrapLines( measure, text, maxWidth ) {
		var lines = [];
		var cur = '';
		var space = false;

		function fits( s ) {
			return measure( s ) <= maxWidth + 0.01;
		}

		function place( word ) {
			var rest = word;
			while ( rest.length && ! fits( rest ) ) {
				var n = 1;
				while ( n < rest.length - 1 && fits( rest.slice( 0, n + 1 ) ) ) {
					n++;
				}
				lines.push( rest.slice( 0, n ) );
				rest = rest.slice( n );
			}
			cur = rest;
		}

		pieces( text ).forEach( function ( p ) {
			if ( cur === '' ) {
				place( p.t );
			} else {
				var cand = cur + ( space ? ' ' : '' ) + p.t;
				if ( fits( cand ) ) {
					cur = cand;
				} else {
					lines.push( cur );
					place( p.t );
				}
			}
			space = p.sp;
		} );

		if ( cur !== '' ) {
			lines.push( cur );
		}
		return lines;
	}

	/**
	 * Shrinks the font until the wrapped text fits the box. Like the original program's data-autofit, the
	 * check is "scrollHeight > clientHeight + 1"; `o.extra(size)` is how far the glyph area sticks out below
	 * the last line box (a font whose content area is taller than the line height always does).
	 */
	function fitText( o ) {
		var size = o.size;
		var lines;
		var h;
		for ( ;; ) {
			lines = wrapLines( o.measureFor( size ), o.text, o.width );
			h = lines.length * size * o.lineHeight;
			var client = Math.round( Math.min( h, o.maxHeight ) );
			var scroll = Math.floor( h + ( o.extra ? o.extra( size ) : 0 ) );
			if ( scroll <= client + 1 || size <= o.min ) {
				break;
			}
			size = Math.max( o.min, size - o.step );
		}
		var overflow = h > o.maxHeight + 1;
		if ( overflow && ! o.noClip ) {
			lines = lines.slice( 0, Math.max( 1, Math.floor( o.maxHeight / ( size * o.lineHeight ) ) ) );
		}
		return { size: size, lines: lines, height: lines.length * size * o.lineHeight, overflow: overflow };
	}

	/* ---------- Canvas helpers ---------- */

	function measurer( ctx, font, ls ) {
		var native = 'letterSpacing' in ctx;
		return function ( s ) {
			ctx.font = font;
			if ( native ) {
				ctx.letterSpacing = ls + 'px';
			}
			var w = ctx.measureText( s ).width;
			return native ? w : w + ls * Array.from( s ).length;
		};
	}

	function metrics( ctx, font ) {
		ctx.font = font;
		if ( 'letterSpacing' in ctx ) {
			ctx.letterSpacing = '0px';
		}
		var m = ctx.measureText( 'Hg' );
		var a = m.fontBoundingBoxAscent !== undefined ? m.fontBoundingBoxAscent : m.actualBoundingBoxAscent;
		var d = m.fontBoundingBoxDescent !== undefined ? m.fontBoundingBoxDescent : m.actualBoundingBoxDescent;
		return { a: a, d: d, h: a + d };
	}

	/** Baseline of a line box of height lh whose top is at `top`. */
	function baselineIn( met, top, lh ) {
		return top + ( lh - met.h ) / 2 + met.a;
	}

	function drawText( ctx, s, x, y, o ) {
		var native = 'letterSpacing' in ctx;
		ctx.font = o.font;
		ctx.fillStyle = o.color;
		ctx.textBaseline = 'alphabetic';
		ctx.textAlign = 'left';
		if ( native ) {
			ctx.letterSpacing = ( o.ls || 0 ) + 'px';
		}
		if ( o.shadow ) {
			ctx.shadowColor = o.shadow.color;
			ctx.shadowOffsetX = ( o.shadow.x || 0 ) * sc( ctx );
			ctx.shadowOffsetY = o.shadow.y * sc( ctx );
			ctx.shadowBlur = o.shadow.blur * sc( ctx );
		}
		if ( native || ! o.ls ) {
			ctx.fillText( s, x, y );
		} else {
			Array.from( s ).forEach( function ( ch ) {
				ctx.fillText( ch, x, y );
				x += ctx.measureText( ch ).width + o.ls;
			} );
		}
		ctx.shadowColor = 'transparent';
		ctx.shadowBlur = 0;
		ctx.shadowOffsetX = 0;
		ctx.shadowOffsetY = 0;
	}

	function fillBox( ctx, x, y, w, h, color, shadow ) {
		ctx.save();
		if ( shadow ) {
			ctx.shadowColor = shadow.color;
			ctx.shadowOffsetX = ( shadow.x || 0 ) * sc( ctx );
			ctx.shadowOffsetY = shadow.y * sc( ctx );
			ctx.shadowBlur = shadow.blur * sc( ctx );
		}
		ctx.fillStyle = color;
		ctx.fillRect( x, y, w, h );
		ctx.restore();
	}

	function drawIcon( ctx, icon, x, y, size, stroke, color ) {
		if ( ! icon ) {
			return;
		}
		var vb = icon.vb;
		var vs = vb ? Math.max( vb[ 2 ], vb[ 3 ] ) : 24;
		ctx.save();
		ctx.translate( x, y );
		ctx.scale( size / vs, size / vs );
		if ( vb ) {
			ctx.translate( -vb[ 0 ] + ( vs - vb[ 2 ] ) / 2, -vb[ 1 ] + ( vs - vb[ 3 ] ) / 2 );
		}
		ctx.strokeStyle = color;
		ctx.fillStyle = color;
		ctx.lineWidth = stroke;
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		icon.paths.forEach( function ( d ) {
			if ( icon.fill ) {
				ctx.fill( new Path2D( d ) );
			} else {
				ctx.stroke( new Path2D( d ) );
			}
		} );
		ctx.restore();
	}

	function upper( s ) {
		return String( s ).toLocaleUpperCase( 'tr' );
	}

	/** Pixels per design unit of this context (shadows are in device pixels, so they need it). */
	function sc( ctx ) {
		return ctx.getTransform().a;
	}

	/** Runs draw() with the element moved by `off` ({x, y} in design units) and returns the box it covers. */
	function moved( ctx, off, box, draw ) {
		var ox = ( off && off.x ) || 0;
		var oy = ( off && off.y ) || 0;
		ctx.save();
		ctx.translate( ox, oy );
		draw();
		ctx.restore();
		return { x: box.x + ox, y: box.y + oy, w: box.w, h: box.h };
	}

	function setup( canvas, scale, height ) {
		var k = scale || SCALE;
		canvas.width = Math.round( W * k );
		canvas.height = Math.round( ( height || H ) * k );
		var ctx = canvas.getContext( '2d' );
		ctx.setTransform( k, 0, 0, k, 0, 0 );
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		return ctx;
	}

	function rgba( tint, alphaOverride ) {
		var p = String( tint ).split( ',' );
		return 'rgba(' + p[ 0 ] + ',' + p[ 1 ] + ',' + p[ 2 ] + ',' + ( alphaOverride === undefined ? p[ 3 ] : alphaOverride ) + ')';
	}

	/** Cover look in percent: dim = strength of the dark gradients, tone = category colour tint, the rest is the photo. */
	var LOOK_DEFAULTS = { dim: 100, tone: 100, brightness: 100, contrast: 106, saturate: 96 };

	function normLook( look ) {
		var out = {};
		Object.keys( LOOK_DEFAULTS ).forEach( function ( k ) {
			var v = look && Number( look[ k ] );
			out[ k ] = v >= 0 && v <= 300 ? v : LOOK_DEFAULTS[ k ];
		} );
		return out;
	}

	/** Multiplies the alpha of an rgba() colour (capped at 1). */
	function fade( color, k ) {
		return String( color ).replace( /^rgba\(([^)]*),\s*([\d.]+)\)$/, function ( m, rgb, a ) {
			return 'rgba(' + rgb + ',' + Math.min( 1, Number( a ) * k ).toFixed(3) + ')';
		} );
	}

	function gradient( ctx, fromBottom, stops, height ) {
		// The stops are fractions of at most 1350 design units, so a story gets the same gradients as a 4:5 cover.
		var h = height || H;
		var r = Math.min( h, 1350 );
		var g = fromBottom ? ctx.createLinearGradient( 0, h, 0, h - r ) : ctx.createLinearGradient( 0, 0, 0, r );
		stops.forEach( function ( s ) {
			g.addColorStop( s[ 0 ], s[ 1 ] );
		} );
		return g;
	}

	function strokeOf( icons, key, spot ) {
		var icon = icons[ key ] || icons.pen;
		if ( ! icon ) {
			return 1.8;
		}
		return icon.stroke + ( spot && ! icon.vb ? ( icon.stroke >= 1.8 ? 0.2 : 0.15 ) : 0 );
	}

	/**
	 * The size to lay text out at: 0 means "fit automatically". `scale` (percent) resizes all texts together;
	 * when it is not 100 the automatic size is worked out first and then scaled.
	 */
	function scaledSize( manual, scale, autoSize ) {
		var k = Number( scale ) > 0 ? Number( scale ) / 100 : 1;
		var base = manual > 0 ? manual : 0;
		if ( k === 1 ) {
			return base;
		}
		return Math.max( 8, Math.round( ( base || autoSize() ) * k ) );
	}

	/* ---------- Cover ---------- */

	function renderCover( canvas, d ) {
		var H = coverHeight( d.height );
		var padTop = H === 1920 ? 140 : 0; // story: keep clear of the app's top and bottom bars
		var padBottom = H === 1920 ? 190 : 0;
		var ctx = setup( canvas, d.scale, H );
		var cat = d.category;
		var icon = d.icons[ cat.icon ] || d.icons.pen;
		var off = d.offsets || {};
		var boxes = {};

		// layer "overlay": everything above the photo, on a transparent canvas (the studio composes it live).
		if ( d.layer !== 'overlay' ) {
			ctx.fillStyle = '#0D0D0C';
			ctx.fillRect( 0, 0, W, H );
			if ( d.photo ) {
				ctx.drawImage( d.photo, 0, 0, W, H );
			}
		}
		var look = normLook( d.look );
		var dimK = look.dim / 100;
		var toneK = look.tone / 100;
		ctx.fillStyle = gradient( ctx, false, [ [ 0, fade( 'rgba(10,10,10,0.56)', dimK ) ], [ 0.16, fade( 'rgba(10,10,10,0.20)', dimK ) ], [ 0.32, 'rgba(10,10,10,0)' ] ], H );
		ctx.fillRect( 0, 0, W, H );
		ctx.fillStyle = gradient( ctx, true, [ [ 0, fade( 'rgba(8,8,8,0.96)', dimK ) ], [ 0.24, fade( 'rgba(8,8,8,0.86)', dimK ) ], [ 0.40, fade( 'rgba(8,8,8,0.42)', dimK ) ], [ 0.56, fade( 'rgba(8,8,8,0.06)', dimK ) ], [ 0.68, 'rgba(8,8,8,0)' ] ], H );
		ctx.fillRect( 0, 0, W, H );
		ctx.fillStyle = gradient( ctx, true, [ [ 0, fade( rgba( cat.tint ), toneK ) ], [ 0.42, rgba( cat.tint, 0 ) ] ], H );
		ctx.fillRect( 0, 0, W, H );

		fillBox( ctx, 0, 0, 16, H, cat.color );

		var fc = 'rgba(248,245,236,0.24)';
		fillBox( ctx, 42, 28, 1010, 1, fc );
		fillBox( ctx, 42, H - 29, 1010, 1, fc );
		fillBox( ctx, 42, 29, 1, H - 58, fc );
		fillBox( ctx, 1051, 29, 1, H - 58, fc );

		/* Badge */
		var lk = Math.min( 1.5, Math.max( 0.7, ( Number( d.labelScale ) || 100 ) / 100 ) ); // badge, brand and author text
		var badgeTop = 52 + padTop;
		var labelFont = '500 ' + 30 * lk + 'px ' + FONT.display;
		var label = upper( cat.name );
		var labelW = measurer( ctx, labelFont, 4.8 * lk )( label );
		var bw = 1 + ( 22 + 32 + 14 + 28 ) * lk + labelW + 1;
		var bh = Math.round( 62 * lk );
		boxes.badge = moved( ctx, off.badge, { x: 66, y: badgeTop, w: bw, h: bh }, function () {
			fillBox( ctx, 66, badgeTop, bw, bh, cat.color, { y: 10, blur: 28, color: 'rgba(0,0,0,0.42)' } );
			var edge = 'rgba(255,255,255,0.16)';
			fillBox( ctx, 66, badgeTop, bw, 1, edge );
			fillBox( ctx, 66, badgeTop + bh - 1, bw, 1, edge );
			fillBox( ctx, 66, badgeTop + 1, 1, bh - 2, edge );
			fillBox( ctx, 66 + bw - 1, badgeTop + 1, 1, bh - 2, edge );
			drawIcon( ctx, icon, 66 + 1 + 22 * lk, badgeTop + bh / 2 - 16 * lk, 32 * lk, strokeOf( d.icons, cat.icon, false ) * 1, CAT_TEXT );
			var lm = metrics( ctx, labelFont );
			drawText( ctx, label, 66 + 1 + ( 22 + 32 + 14 ) * lk, baselineIn( lm, badgeTop + bh / 2 - 15 * lk + 0.5, 30 * lk ), { font: labelFont, color: CAT_TEXT, ls: 4.8 * lk } );
		} );

		/* Brand (right) */
		var cy = badgeTop + bh / 2;
		var right = 1024;
		var logo = d.logo;
		var lw = 0;
		var lh = 52;
		if ( logo ) {
			lw = Math.min( 140, ( logo.width / logo.height ) * lh );
		}
		var bf = '500 ' + 18 * lk + 'px ' + FONT.display;
		var bt = d.brand ? upper( d.brand ) : '';
		var btw = d.brand ? measurer( ctx, bf, 3.6 * lk )( bt ) : 0;
		var bx = right - lw - ( logo ? 14 : 0 ) - btw;
		if ( d.brand || logo ) {
			var bleft = d.brand ? bx : right - lw;
			boxes.brand = moved( ctx, off.brand, { x: bleft, y: cy - 26, w: right - bleft, h: 52 }, function () {
				if ( d.brand ) {
					var bm = metrics( ctx, bf );
					drawText( ctx, bt, bx, cy - bm.h / 2 + bm.a, { font: bf, color: 'rgba(248,245,236,0.90)', ls: 3.6 * lk, shadow: { y: 2, blur: 10, color: 'rgba(0,0,0,0.5)' } } );
				}
				if ( logo ) {
					var lx = right - lw;
					var ly = cy - lh / 2;
					ctx.save();
					ctx.shadowColor = 'rgba(0,0,0,0.45)';
					ctx.shadowOffsetY = 6 * sc( ctx );
					ctx.shadowBlur = 20 * sc( ctx );
					ctx.fillStyle = '#000';
					roundRect( ctx, lx, ly, lw, lh, 4 );
					ctx.fill();
					ctx.restore();
					ctx.save();
					roundRect( ctx, lx, ly, lw, lh, 4 );
					ctx.clip();
					ctx.drawImage( logo, lx, ly, lw, lh );
					ctx.restore();
				}
			} );
		}

		/* Content, laid out from the bottom edge (1294) */
		var total = d.total || 1;
		var authorFont = '500 ' + 28 * lk + 'px ' + FONT.display;
		var counterFont = '500 ' + 22 * lk + 'px ' + FONT.display;
		var am = metrics( ctx, authorFont );
		var cm = metrics( ctx, counterFont );
		var metaH = total > 1 ? Math.max( 28 * lk * 1.1, cm.h ) : 28 * lk * 1.1;
		var bottom = H - 56 - padBottom;
		var metaTop = bottom - metaH;
		var rule = metaTop - 22 - 1;
		boxes.meta = moved( ctx, off.meta, { x: 66, y: rule - 6, w: 950, h: bottom - rule + 6 }, function () {
			fillBox( ctx, 66, rule, 950, 1, 'rgba(248,245,236,0.28)' );
			drawText( ctx, upper( d.author ), 66, baselineIn( am, metaTop + ( metaH - 28 * lk * 1.1 ) / 2, 28 * lk * 1.1 ), { font: authorFont, color: CAT_TEXT, ls: 4.48 * lk } );
			if ( total > 1 ) {
				var ctext = pad2( d.page ) + ' / ' + pad2( total ) + ' ';
				var cw = measurer( ctx, counterFont, 3.08 * lk )( ctext );
				var arrow = 20 * lk;
				var cx = 1016 - cw - arrow;
				var cb = baselineIn( cm, metaTop + ( metaH - cm.h ) / 2, cm.h );
				drawText( ctx, ctext, cx, cb, { font: counterFont, color: cat.accent, ls: 3.08 * lk } );
				var ay = cb - 22 * lk * 0.34;
				ctx.save();
				ctx.strokeStyle = cat.accent;
				ctx.lineWidth = 2;
				ctx.lineCap = 'round';
				ctx.lineJoin = 'round';
				ctx.beginPath();
				ctx.moveTo( cx + cw, ay );
				ctx.lineTo( cx + cw + arrow - 2, ay );
				ctx.moveTo( cx + cw + arrow - 8 * lk, ay - 5 * lk );
				ctx.lineTo( cx + cw + arrow - 2, ay );
				ctx.lineTo( cx + cw + arrow - 8 * lk, ay + 5 * lk );
				ctx.stroke();
				ctx.restore();
			}
		} );

		var titleBottom = rule - 32;
		var fitTitle = function ( manual ) {
			return fitText( {
				text: d.title,
				size: manual || 62,
				min: manual || 34,
				step: 1.5,
				width: 950,
				lineHeight: 1.15,
				maxHeight: 440,
				noClip: !! manual,
				extra: function ( s ) {
					var fm = metrics( ctx, '700 ' + s + 'px ' + FONT.serif );
					return ( Math.round( fm.a ) + Math.round( fm.d ) - s * 1.15 ) / 2;
				},
				measureFor: function ( s ) {
					return measurer( ctx, '700 ' + s + 'px ' + FONT.serif, -0.018 * s );
				}
			} );
		};
		var tfit = fitTitle( scaledSize( d.titleSize, d.sizeScale, function () {
			return fitTitle( 0 ).size;
		} ) );
		var tfont = '700 ' + tfit.size + 'px ' + FONT.serif;
		var tm = metrics( ctx, tfont );
		var tlh = tfit.size * 1.15;
		var ttop = titleBottom - tfit.height;
		boxes.title = moved( ctx, off.title, { x: 66, y: ttop - 29, w: 950, h: tfit.height + 29 }, function () {
			tfit.lines.forEach( function ( line, i ) {
				drawText( ctx, line, 66, baselineIn( tm, ttop + i * tlh, tlh ), { font: tfont, color: '#F8F5EC', ls: -0.018 * tfit.size, shadow: { y: 4, blur: 24, color: 'rgba(0,0,0,0.55)' } } );
			} );
			fillBox( ctx, 66, ttop - 24 - 5, 84, 5, cat.accent );
		} );
		return { titleSize: tfit.size, overflow: tfit.overflow, boxes: boxes };
	}

	/** Puts the photo and the overlay together on one canvas (the live preview; exports use renderCover directly). */
	function composeCover( canvas, photo, overlay ) {
		if ( canvas.width !== overlay.width || canvas.height !== overlay.height ) {
			canvas.width = overlay.width;
			canvas.height = overlay.height;
		}
		var ctx = canvas.getContext( '2d' );
		ctx.fillStyle = '#0D0D0C';
		ctx.fillRect( 0, 0, canvas.width, canvas.height );
		if ( photo ) {
			ctx.drawImage( photo, 0, 0, canvas.width, canvas.height );
		}
		ctx.drawImage( overlay, 0, 0 );
	}

	/* ---------- Quote card ---------- */

	function renderSpot( canvas, d ) {
		var ctx = setup( canvas, d.scale );
		var off = d.offsets || {};
		var boxes = {};
		var cat = d.category;
		var icon = d.icons[ cat.icon ] || d.icons.pen;
		var ink = '#141414';

		ctx.fillStyle = PAPER;
		ctx.fillRect( 0, 0, W, H );

		var fitSpot = function ( manual ) {
			return fitText( {
				text: d.spot,
				size: manual || 38,
				min: manual || 26,
				step: 1.5,
				width: 928,
				lineHeight: 1.56,
				maxHeight: 980,
				noClip: !! manual,
				measureFor: function ( s ) {
					return measurer( ctx, '400 ' + s + 'px ' + FONT.serif, 0 );
				}
			} );
		};
		var fit = fitSpot( scaledSize( d.textSize, d.sizeScale, function () {
			return fitSpot( 0 ).size;
		} ) );
		var sfont = '400 ' + fit.size + 'px ' + FONT.serif;
		var sm = metrics( ctx, sfont );
		var slh = fit.size * 1.56;
		var stop = 680 - fit.height / 2;
		boxes.text = moved( ctx, off.text, { x: 76, y: stop, w: 928, h: fit.height }, function () {
			fit.lines.forEach( function ( line, i ) {
				drawText( ctx, line, 76, baselineIn( sm, stop + i * slh, slh ), { font: sfont, color: ink, ls: 0 } );
			} );
		} );

		if ( d.frameMask ) {
			ctx.drawImage( tintedFrame( d.frameMask, '#1A1A18' ), 0, 0, W, H );
		}

		/* Opening quote */
		var qfont = '700 168px ' + FONT.serif;
		var qm = metrics( ctx, qfont );
		var qow = measurer( ctx, qfont, 0 )( '“' ) + 36;
		fillBox( ctx, 60, 2, qow, 168 * 0.85, PAPER );
		drawText( ctx, '“', 60 + 18, baselineIn( qm, 2, 168 * 0.85 ), { font: qfont, color: ink, ls: 0 } );

		/* Category badge */
		var bfont = '500 22px ' + FONT.display;
		var blabel = upper( cat.name );
		var blw = measurer( ctx, bfont, 2.64 )( blabel );
		var bw = 22 + 24 + 10 + blw + 22;
		var bx = 1012 - bw;
		fillBox( ctx, bx - 10, 4 - 10, bw + 20, 44 + 20, PAPER );
		fillBox( ctx, bx, 4, bw, 44, cat.color );
		drawIcon( ctx, icon, bx + 22, 4 + 10, 24, strokeOf( d.icons, cat.icon, true ), CAT_TEXT );
		var bm = metrics( ctx, bfont );
		drawText( ctx, blabel, bx + 22 + 24 + 10, baselineIn( bm, 4 + 10 + 1, 22 ), { font: bfont, color: CAT_TEXT, ls: 2.64 } );

		/* Page number */
		var pfont = '700 42px ' + FONT.display;
		var ptext = d.page + '/' + d.total;
		var pw = measurer( ctx, pfont, 1.68 )( ptext );
		var pm = metrics( ctx, pfont );
		fillBox( ctx, 68, 1304, pw + 44, 42, PAPER );
		drawText( ctx, ptext, 68 + 22, baselineIn( pm, 1304, 42 ), { font: pfont, color: cat.color, ls: 1.68 } );

		/* Short title reference */
		var rfont = '400 18px ' + FONT.sans;
		var rmeasure = measurer( ctx, rfont, 0 );
		var rtext = normalize( d.shortTitle || '' );
		while ( rtext.length > 1 && rmeasure( rtext ) > 640 - 32 ) {
			rtext = rtext.slice( 0, -2 ).trimEnd() + '…';
		}
		var rm = metrics( ctx, rfont );
		var rw = rmeasure( rtext );
		var rtop = 1339 - rm.h;
		fillBox( ctx, 520 - ( rw + 32 ) / 2, rtop, rw + 32, rm.h, PAPER );
		drawText( ctx, rtext, 520 - rw / 2, rtop + rm.a, { font: rfont, color: '#4E4D45', ls: 0 } );

		/* Closing quote */
		var cw = qow;
		var cbox = 20 + 168 * 0.42;
		var cx = 1020 - cw;
		var cyTop = 1346 - cbox;
		fillBox( ctx, cx, cyTop, cw, cbox, PAPER );
		drawText( ctx, '”', cx + 18, baselineIn( qm, cyTop + 20, 168 * 0.42 ), { font: qfont, color: ink, ls: 0 } );
		return { textSize: fit.size, overflow: fit.overflow, boxes: boxes };
	}

	function roundRect( ctx, x, y, w, h, r ) {
		ctx.beginPath();
		ctx.moveTo( x + r, y );
		ctx.arcTo( x + w, y, x + w, y + h, r );
		ctx.arcTo( x + w, y + h, x, y + h, r );
		ctx.arcTo( x, y + h, x, y, r );
		ctx.arcTo( x, y, x + w, y, r );
		ctx.closePath();
	}

	function pad2( n ) {
		return ( n < 10 ? '0' : '' ) + n;
	}

	/** The baked ink-edge frame (alpha only) filled with one colour; cached. */
	function tintedFrame( mask, color ) {
		if ( frameCache.mask === mask && frameCache.color === color ) {
			return frameCache.canvas;
		}
		var c = document.createElement( 'canvas' );
		c.width = W * SCALE;
		c.height = H * SCALE;
		var x = c.getContext( '2d' );
		x.fillStyle = color;
		x.fillRect( 0, 0, c.width, c.height );
		x.globalCompositeOperation = 'destination-in';
		x.drawImage( mask, 0, 0, c.width, c.height );
		frameCache = { mask: mask, canvas: c, color: color };
		return c;
	}

	/* ---------- Cover photo ---------- */

	function gaussianKernel( sigma ) {
		var r = Math.ceil( sigma * 3 );
		var k = new Float32Array( 2 * r + 1 );
		var sum = 0;
		for ( var i = -r; i <= r; i++ ) {
			k[ i + r ] = Math.exp( -( i * i ) / ( 2 * sigma * sigma ) );
			sum += k[ i + r ];
		}
		for ( var j = 0; j < k.length; j++ ) {
			k[ j ] /= sum;
		}
		return k;
	}

	function blurPlane( src, w, h, k ) {
		var r = ( k.length - 1 ) / 2;
		var tmp = new Float32Array( w * h );
		var out = new Float32Array( w * h );
		var x;
		var y;
		var i;
		var acc;
		for ( y = 0; y < h; y++ ) {
			for ( x = 0; x < w; x++ ) {
				acc = 0;
				for ( i = -r; i <= r; i++ ) {
					var xx = x + i < 0 ? 0 : ( x + i >= w ? w - 1 : x + i );
					acc += src[ y * w + xx ] * k[ i + r ];
				}
				tmp[ y * w + x ] = acc;
			}
		}
		for ( y = 0; y < h; y++ ) {
			for ( x = 0; x < w; x++ ) {
				acc = 0;
				for ( i = -r; i <= r; i++ ) {
					var yy = y + i < 0 ? 0 : ( y + i >= h ? h - 1 : y + i );
					acc += tmp[ yy * w + x ] * k[ i + r ];
				}
				out[ y * w + x ] = acc;
			}
		}
		return out;
	}

	function clamp255( v ) {
		return v < 0 ? 0 : ( v > 255 ? 255 : v );
	}

	/** Unsharp mask (when enlarging), then the cover's contrast(1.06) saturate(0.96) look. */
	function finishPixels( data, w, h, sharpen, look ) {
		var lk = normLook( look );
		var n = w * h;
		var p;
		var c;
		if ( sharpen ) {
			var k = gaussianKernel( 1.8 );
			for ( c = 0; c < 3; c++ ) {
				var plane = new Float32Array( n );
				for ( p = 0; p < n; p++ ) {
					plane[ p ] = data[ p * 4 + c ];
				}
				var blurred = blurPlane( plane, w, h, k );
				for ( p = 0; p < n; p++ ) {
					var diff = plane[ p ] - blurred[ p ];
					if ( Math.abs( diff ) >= 3 ) {
						data[ p * 4 + c ] = clamp255( plane[ p ] + diff * 1.2 );
					}
				}
			}
		}
		var s = lk.saturate / 100;
		var bk = lk.brightness / 100;
		var ck = lk.contrast / 100;
		var m = [ 0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s ];
		for ( p = 0; p < n; p++ ) {
			var i4 = p * 4;
			var r = clamp255( ( data[ i4 ] * bk / 255 - 0.5 ) * ck * 255 + 127.5 );
			var g = clamp255( ( data[ i4 + 1 ] * bk / 255 - 0.5 ) * ck * 255 + 127.5 );
			var b = clamp255( ( data[ i4 + 2 ] * bk / 255 - 0.5 ) * ck * 255 + 127.5 );
			data[ i4 ] = clamp255( m[ 0 ] * r + m[ 1 ] * g + m[ 2 ] * b );
			data[ i4 + 1 ] = clamp255( m[ 3 ] * r + m[ 4 ] * g + m[ 5 ] * b );
			data[ i4 + 2 ] = clamp255( m[ 6 ] * r + m[ 7 ] * g + m[ 8 ] * b );
		}
	}

	var PRESETS = { center: [ 0.5, 0.5 ], top: [ 0.5, 0 ], bottom: [ 0.5, 1 ], left: [ 0, 0.5 ], right: [ 1, 0.5 ] };

	function clamp01( v ) {
		v = Number( v );
		return v >= 0 && v <= 1 ? v : ( v > 1 ? 1 : 0.5 );
	}

	/** A view is a preset name or { fx, fy, zoom, mode }: where the crop sits (0..1), zoom 1..4, cover|contain. */
	function normView( view ) {
		var v = typeof view === 'string' ? { fx: ( PRESETS[ view ] || PRESETS.center )[ 0 ], fy: ( PRESETS[ view ] || PRESETS.center )[ 1 ] } : ( view || {} );
		var zoom = Number( v.zoom );
		return {
			h: coverHeight( v.h ),
			fx: clamp01( v.fx === undefined ? 0.5 : v.fx ),
			fy: clamp01( v.fy === undefined ? 0.5 : v.fy ),
			zoom: zoom >= 1 && zoom <= 4 ? zoom : ( zoom > 4 ? 4 : 1 ),
			mode: v.mode === 'contain' ? 'contain' : 'cover'
		};
	}

	/** Crop rectangle (source pixels) for a 4:5 cover at the given view. */
	function cropRect( srcW, srcH, view ) {
		var v = normView( view );
		var ratio = W / v.h;
		var cw;
		var ch;
		if ( srcW / srcH > ratio ) {
			ch = srcH;
			cw = Math.min( srcW, Math.max( 1, Math.round( srcH * ratio ) ) );
		} else {
			cw = srcW;
			ch = Math.min( srcH, Math.max( 1, Math.round( srcW / ratio ) ) );
		}
		cw = Math.max( 1, Math.round( cw / v.zoom ) );
		ch = Math.max( 1, Math.round( ch / v.zoom ) );
		return { x: Math.round( ( srcW - cw ) * v.fx ), y: Math.round( ( srcH - ch ) * v.fy ), w: cw, h: ch };
	}

	/** Start of the window of `win` samples with the most detail (centre-biased); returns 0..1 of the free range. */
	function bestWindow( energy, win ) {
		var n = energy.length;
		if ( win >= n ) {
			return 0.5;
		}
		var sum = 0;
		var i;
		for ( i = 0; i < win; i++ ) {
			sum += energy[ i ];
		}
		var best = -1;
		var bestAt = 0;
		var free = n - win;
		for ( i = 0; i <= free; i++ ) {
			if ( i > 0 ) {
				sum += energy[ i + win - 1 ] - energy[ i - 1 ];
			}
			var score = sum * ( 1 - 0.15 * Math.abs( i / free - 0.5 ) * 2 );
			if ( score > best ) {
				best = score;
				bestAt = i;
			}
		}
		return bestAt / free;
	}

	/** Picks the crop position that keeps the most detailed part of the photo. */
	function autoFocus( img, height ) {
		var sw = img.naturalWidth || img.width;
		var sh = img.naturalHeight || img.height;
		var r = cropRect( sw, sh, { fx: 0.5, fy: 0.5, h: height } );
		if ( r.w >= sw && r.h >= sh ) {
			return { fx: 0.5, fy: 0.5 };
		}
		var k = Math.min( 1, 180 / Math.max( sw, sh ) );
		var w = Math.max( 2, Math.round( sw * k ) );
		var h = Math.max( 2, Math.round( sh * k ) );
		var c = document.createElement( 'canvas' );
		c.width = w;
		c.height = h;
		var x = c.getContext( '2d', { willReadFrequently: true } );
		x.drawImage( img, 0, 0, w, h );
		var px = x.getImageData( 0, 0, w, h ).data;
		var lum = function ( i ) {
			return px[ i * 4 ] * 0.299 + px[ i * 4 + 1 ] * 0.587 + px[ i * 4 + 2 ] * 0.114;
		};
		var cols = new Float32Array( w );
		var rowsE = new Float32Array( h );
		for ( var yy = 0; yy < h - 1; yy++ ) {
			for ( var xx = 0; xx < w - 1; xx++ ) {
				var i = yy * w + xx;
				var e = Math.abs( lum( i ) - lum( i + 1 ) ) + Math.abs( lum( i ) - lum( i + w ) );
				cols[ xx ] += e;
				rowsE[ yy ] += e;
			}
		}
		return {
			fx: r.w < sw ? bestWindow( cols, Math.round( r.w * k ) ) : 0.5,
			fy: r.h < sh ? bestWindow( rowsE, Math.round( r.h * k ) ) : 0.5
		};
	}

	/**
	 * Cover photo for the card, as a canvas (2160x2700, or 540x675 for quick previews while dragging).
	 * "cover" fills the frame with a 4:5 crop; "contain" shows the whole photo over a blurred copy of itself.
	 */
	function preparePhoto( img, view, quick, look ) {
		var v = normView( view );
		var sw = img.naturalWidth || img.width;
		var sh = img.naturalHeight || img.height;
		var scale = quick ? 0.25 : 1;
		var cw = W * SCALE * scale;
		var ch = v.h * SCALE * scale;
		var c = document.createElement( 'canvas' );
		c.width = cw;
		c.height = ch;
		var x = c.getContext( '2d', { willReadFrequently: true } );
		x.imageSmoothingEnabled = true;
		x.imageSmoothingQuality = 'high';
		var lk = normLook( look );
		if ( quick && 'filter' in x ) {
			x.filter = 'brightness(' + lk.brightness + '%) contrast(' + lk.contrast + '%) saturate(' + lk.saturate + '%)';
		}
		var info = { srcWidth: sw, srcHeight: sh, mode: v.mode };
		var upscale;

		if ( v.mode === 'contain' ) {
			var fit = Math.min( cw / sw, ch / sh );
			var dw = sw * fit;
			var dh = sh * fit;
			var small = document.createElement( 'canvas' );
			small.width = 36;
			small.height = 45;
			var sx = small.getContext( '2d' );
			sx.imageSmoothingQuality = 'high';
			var back = cropRect( sw, sh, { fx: 0.5, fy: 0.5, h: v.h } );
			sx.drawImage( img, back.x, back.y, back.w, back.h, 0, 0, 36, 45 );
			x.drawImage( small, 0, 0, cw, ch );
			x.fillStyle = 'rgba(0,0,0,0.38)';
			x.fillRect( 0, 0, cw, ch );
			var dy = ( ch - dh ) * v.fy;
			x.drawImage( img, 0, 0, sw, sh, ( cw - dw ) / 2, dy, dw, dh );
			upscale = fit / scale;
			info.cropWidth = sw;
			info.cropHeight = sh;
			info.slackY = ( ch - dh ) / scale / SCALE;
			info.lowRes = ( dh / scale ) / sh > 3.86;
		} else {
			var r = cropRect( sw, sh, v );
			x.drawImage( img, r.x, r.y, r.w, r.h, 0, 0, cw, ch );
			upscale = Math.max( ( W * SCALE ) / r.w, ( v.h * SCALE ) / r.h );
			info.cropWidth = r.w;
			info.cropHeight = r.h;
			info.lowRes = r.h < 700;
		}

		if ( ! quick ) {
			var px = x.getImageData( 0, 0, cw, ch );
			finishPixels( px.data, cw, ch, upscale > 1.15, lk );
			x.putImageData( px, 0, 0 );
		}
		info.canvas = c;
		return info;
	}

	function ensureFonts( text ) {
		if ( ! document.fonts || ! document.fonts.load ) {
			return Promise.resolve();
		}
		var sample = ( text || '' ) + 'ğüşıöçĞÜŞİÖÇâîû“”’ 0123456789/';
		return Promise.all( [ '400 38px Lora', '700 62px Lora', '500 30px Oswald', '700 42px Oswald', '400 18px Inter' ].map( function ( f ) {
			return document.fonts.load( f, sample );
		} ) );
	}

	function loadImage( url, cors ) {
		return new Promise( function ( resolve, reject ) {
			var img = new Image();
			if ( cors ) {
				img.crossOrigin = 'anonymous';
			}
			img.onload = function () {
				resolve( img );
			};
			img.onerror = function () {
				reject( new Error( 'image' ) );
			};
			img.src = url;
		} );
	}

	return {
		W: W, H: H, HEIGHTS: HEIGHTS, coverHeight: coverHeight, SCALE: SCALE, PRESETS: PRESETS,
		normalize: normalize, pieces: pieces, wrapLines: wrapLines, fitText: fitText, cropRect: cropRect, normView: normView, scaledSize: scaledSize, normLook: normLook, LOOK_DEFAULTS: LOOK_DEFAULTS,
		bestWindow: bestWindow, autoFocus: autoFocus,
		renderCover: renderCover, composeCover: composeCover, renderSpot: renderSpot, preparePhoto: preparePhoto,
		ensureFonts: ensureFonts, loadImage: loadImage
	};
} ) );
