/**
 * SMI Studio: helpers shared by the image renderer and the interface. Pure functions, usable in the browser
 * (window.SmiStudio) and in Node (the tests).
 */
( function ( root, factory ) {
	'use strict';
	if ( typeof module === 'object' && module.exports ) {
		module.exports = factory();
	} else {
		root.SmiStudio = factory();
	}
}( typeof self !== 'undefined' ? self : this, function () {
	'use strict';

	var TR_MAP = {
		'ç': 'c', 'Ç': 'c', 'ğ': 'g', 'Ğ': 'g', 'ı': 'i', 'İ': 'i', 'ö': 'o', 'Ö': 'o',
		'ş': 's', 'Ş': 's', 'ü': 'u', 'Ü': 'u', 'â': 'a', 'Â': 'a', 'î': 'i', 'Î': 'i',
		'û': 'u', 'Û': 'u'
	};

	/** File-name friendly slug; Turkish letters become ASCII. Same rule as Categories::slugify() in PHP. */
	function slugify( text, maxLen ) {
		maxLen = maxLen || 60;
		var cleaned = String( text ).replace( /[çÇğĞıİöÖşŞüÜâÂîÎûÛ]/g, function ( ch ) {
			return TR_MAP[ ch ];
		} ).toLowerCase().replace( /[^a-z0-9]+/g, '-' ).replace( /^-+|-+$/g, '' );

		if ( cleaned.length <= maxLen ) {
			return cleaned || 'gorsel';
		}
		var truncated = cleaned.slice( 0, maxLen );
		if ( truncated.indexOf( '-' ) !== -1 ) {
			truncated = truncated.slice( 0, truncated.lastIndexOf( '-' ) );
		}
		return truncated.replace( /^-+|-+$/g, '' ) || 'gorsel';
	}

	/** Shortens a long title at a word boundary and appends an ellipsis. */
	function shortenTitle( text, maxLen ) {
		maxLen = maxLen || 64;
		text = String( text ).split( /\s+/ ).filter( Boolean ).join( ' ' );
		if ( text.length <= maxLen ) {
			return text;
		}
		var cut = text.slice( 0, maxLen - 1 );
		var space = cut.lastIndexOf( ' ' );
		var truncated = ( space === -1 ? cut : cut.slice( 0, space ) ).replace( /[ ,;:-]+$/, '' );
		return ( truncated || text.slice( 0, maxLen - 1 ) ) + '…';
	}

	var SPOT_MIN = 250;
	var SPOT_MAX = 500;
	var SKIP_PREFIX = /^(fotoğraf:|fotograf:|kaynak:|görsel:|gorsel:)/i;

	/**
	 * Quote card candidates, word for word from the post: paragraphs of 250-500 characters, or one to three
	 * consecutive sentences of a longer paragraph. At most 12. Captions and sub-headings are skipped.
	 */
	function extractSpots( paragraphs ) {
		var cands = [];
		var seen = {};
		var total = paragraphs.length;

		function add( text, pi, from, to, whole ) {
			var cleaned = String( text ).split( /\s+/ ).filter( Boolean ).join( ' ' );
			if ( cleaned.length >= SPOT_MIN && cleaned.length <= SPOT_MAX && ! seen[ cleaned ] ) {
				seen[ cleaned ] = true;
				cands.push( { text: cleaned, pi: pi, from: from, to: to, whole: whole, order: cands.length, score: scoreSpot( cleaned, pi, total, whole ) } );
			}
		}

		paragraphs.forEach( function ( raw, pi ) {
			var p = String( raw ).trim();
			if ( SKIP_PREFIX.test( p ) ) {
				return;
			}
			if ( p.length < 110 && ! /[.!?”"]$/.test( p ) ) {
				return;
			}
			if ( p.length >= SPOT_MIN && p.length <= SPOT_MAX ) {
				add( p, pi, 0, 0, true );
				return;
			}
			if ( p.length > SPOT_MAX ) {
				var sentences = p.split( /(?<=[.!?])\s+/ ).map( function ( x ) {
					return x.trim();
				} ).filter( Boolean );
				sentences.forEach( function ( s1, i ) {
					add( s1, pi, i, i, false );
					if ( i + 1 < sentences.length ) {
						add( s1 + ' ' + sentences[ i + 1 ], pi, i, i + 1, false );
					}
					if ( i + 2 < sentences.length ) {
						add( s1 + ' ' + sentences[ i + 1 ] + ' ' + sentences[ i + 2 ], pi, i, i + 2, false );
					}
				} );
			}
		} );

		// Best first; a candidate that shares sentences with a better one is dropped.
		cands.sort( function ( x, y ) {
			return y.score - x.score || x.order - y.order;
		} );
		var picked = [];
		cands.forEach( function ( c ) {
			var clash = picked.some( function ( q ) {
				return q.pi === c.pi && c.from <= q.to && q.from <= c.to;
			} );
			if ( ! clash && picked.length < 12 ) {
				picked.push( c );
			}
		} );

		return picked.map( function ( c ) {
			return c.text;
		} );
	}

	var CONTRAST = /(^|\s)(ama|ancak|fakat|oysa|çünkü|aslında|nitekim|dolayısıyla|sonuç olarak|hiçbir|asla|hiç)(\s|,)/gi;
	var CONNECTIVE_START = /^(ve|ama|ancak|fakat|çünkü|ayrıca|bununla birlikte|yine de|ise|ki|de|da)\b/i;

	/**
	 * How well a passage works as a quote card (higher is better): quoted speech, a self-contained paragraph,
	 * a length near the middle of the range, a turn of argument, and a place near the start or end of the post
	 * score; link-like text, long numbers, brackets and a start that depends on the previous sentence lose points.
	 */
	function scoreSpot( text, pi, total, whole ) {
		var score = 0;
		var m;
		if ( /[“”«»]/.test( text ) || /"[^"]{20,}"/.test( text ) ) {
			score += 3;
		}
		if ( whole ) {
			score += 1.5;
		}
		score += 2 - Math.min( 2, Math.abs( text.length - 380 ) / 60 );
		var hits = 0;
		CONTRAST.lastIndex = 0;
		while ( ( m = CONTRAST.exec( text ) ) && hits < 3 ) {
			hits++;
		}
		score += Math.min( 1.5, hits * 0.75 );
		if ( /\?/.test( text ) ) {
			score += 1;
		}
		if ( pi <= 1 ) {
			score += 1;
		} else if ( total > 3 && pi >= total - 2 ) {
			score += 0.75;
		}
		if ( /https?:\/\/|www\./i.test( text ) ) {
			score -= 4;
		}
		if ( ( text.match( /\d/g ) || [] ).length > 12 ) {
			score -= 2;
		}
		if ( ( text.match( /[()\[\]]/g ) || [] ).length > 4 ) {
			score -= 1;
		}
		if ( CONNECTIVE_START.test( text ) ) {
			score -= 1.5;
		}
		if ( /^[a-zçğıöşü]/.test( text ) ) {
			score -= 2;
		}
		if ( ! /[.!?”"»]$/.test( text ) ) {
			score -= 1;
		}
		return score;
	}

	/** Index of the template category that fits the post's category names (exact slug, then partial); 0 if none. */
	function matchCategory( names, categories ) {
		var i;
		var j;
		var slug;
		for ( i = 0; i < names.length; i++ ) {
			slug = slugify( names[ i ] );
			for ( j = 0; j < categories.length; j++ ) {
				if ( categories[ j ].slug === slug ) {
					return j;
				}
			}
		}
		for ( i = 0; i < names.length; i++ ) {
			slug = slugify( names[ i ] );
			for ( j = 0; j < categories.length; j++ ) {
				if ( slug.indexOf( categories[ j ].slug ) !== -1 || categories[ j ].slug.indexOf( slug ) !== -1 ) {
					return j;
				}
			}
		}
		return 0;
	}

	function isObj( v ) {
		return v !== null && typeof v === 'object' && ! Array.isArray( v );
	}

	/** Template layout over the common layout: own values win, groups (cover, spot, look) are merged value by value. */
	function mergeLayout( common, own ) {
		var out = {};
		[ common, own ].forEach( function ( src ) {
			Object.keys( src || {} ).forEach( function ( k ) {
				var v = src[ k ];
				if ( isObj( v ) ) {
					out[ k ] = Object.assign( {}, isObj( out[ k ] ) ? out[ k ] : {}, v );
				} else if ( v !== undefined && v !== null ) {
					out[ k ] = v;
				}
			} );
		} );
		return out;
	}

	/** What is left of a layout when everything equal to the common layout is taken away. */
	function diffLayout( layout, common ) {
		var out = {};
		common = common || {};
		Object.keys( layout || {} ).forEach( function ( k ) {
			var v = layout[ k ];
			if ( isObj( v ) ) {
				var group = {};
				Object.keys( v ).forEach( function ( j ) {
					var c = isObj( common[ k ] ) ? common[ k ][ j ] : undefined;
					if ( JSON.stringify( v[ j ] ) !== JSON.stringify( c ) ) {
						group[ j ] = v[ j ];
					}
				} );
				if ( Object.keys( group ).length ) {
					out[ k ] = group;
				}
			} else if ( v !== common[ k ] ) {
				out[ k ] = v;
			}
		} );
		return out;
	}

	return { mergeLayout: mergeLayout, diffLayout: diffLayout, slugify: slugify, shortenTitle: shortenTitle, extractSpots: extractSpots, scoreSpot: scoreSpot, matchCategory: matchCategory, SPOT_MIN: SPOT_MIN, SPOT_MAX: SPOT_MAX };
} ) );
