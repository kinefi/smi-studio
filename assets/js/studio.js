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

	return { slugify: slugify, shortenTitle: shortenTitle };
} ) );
