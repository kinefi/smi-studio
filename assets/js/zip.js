/**
 * Minimal ZIP writer (stored, no compression: PNG files are already compressed). Names are UTF-8.
 * createZip( [ { name: 'a.png', data: Uint8Array } ] ) returns a Uint8Array.
 */
( function ( root, factory ) {
	'use strict';
	if ( typeof module === 'object' && module.exports ) {
		module.exports = factory();
	} else {
		root.SmiZip = factory();
	}
}( typeof self !== 'undefined' ? self : this, function () {
	'use strict';

	var table = null;

	function crc32( data ) {
		if ( ! table ) {
			table = new Uint32Array( 256 );
			for ( var n = 0; n < 256; n++ ) {
				var c = n;
				for ( var k = 0; k < 8; k++ ) {
					c = c & 1 ? 0xEDB88320 ^ ( c >>> 1 ) : c >>> 1;
				}
				table[ n ] = c >>> 0;
			}
		}
		var crc = 0xFFFFFFFF;
		for ( var i = 0; i < data.length; i++ ) {
			crc = table[ ( crc ^ data[ i ] ) & 0xFF ] ^ ( crc >>> 8 );
		}
		return ( crc ^ 0xFFFFFFFF ) >>> 0;
	}

	function utf8( s ) {
		if ( typeof TextEncoder !== 'undefined' ) {
			return new TextEncoder().encode( s );
		}
		return new Uint8Array( Buffer.from( s, 'utf8' ) );
	}

	/** MS-DOS date and time of a JS Date. */
	function dos( d ) {
		return {
			time: ( d.getHours() << 11 ) | ( d.getMinutes() << 5 ) | ( d.getSeconds() >> 1 ),
			date: ( ( Math.max( d.getFullYear(), 1980 ) - 1980 ) << 9 ) | ( ( d.getMonth() + 1 ) << 5 ) | d.getDate()
		};
	}

	function createZip( files, when ) {
		var stamp = dos( when || new Date() );
		var parts = [];
		var central = [];
		var offset = 0;

		files.forEach( function ( f ) {
			var name = utf8( f.name );
			var size = f.data.length;
			var crc = crc32( f.data );

			var local = new DataView( new ArrayBuffer( 30 ) );
			local.setUint32( 0, 0x04034b50, true );
			local.setUint16( 4, 20, true );
			local.setUint16( 6, 0x0800, true );
			local.setUint16( 8, 0, true );
			local.setUint16( 10, stamp.time, true );
			local.setUint16( 12, stamp.date, true );
			local.setUint32( 14, crc, true );
			local.setUint32( 18, size, true );
			local.setUint32( 22, size, true );
			local.setUint16( 26, name.length, true );
			local.setUint16( 28, 0, true );
			parts.push( new Uint8Array( local.buffer ), name, f.data );

			var cen = new DataView( new ArrayBuffer( 46 ) );
			cen.setUint32( 0, 0x02014b50, true );
			cen.setUint16( 4, 20, true );
			cen.setUint16( 6, 20, true );
			cen.setUint16( 8, 0x0800, true );
			cen.setUint16( 10, 0, true );
			cen.setUint16( 12, stamp.time, true );
			cen.setUint16( 14, stamp.date, true );
			cen.setUint32( 16, crc, true );
			cen.setUint32( 20, size, true );
			cen.setUint32( 24, size, true );
			cen.setUint16( 28, name.length, true );
			cen.setUint32( 42, offset, true );
			central.push( new Uint8Array( cen.buffer ), name );

			offset += 30 + name.length + size;
		} );

		var centralSize = central.reduce( function ( n, p ) {
			return n + p.length;
		}, 0 );
		var end = new DataView( new ArrayBuffer( 22 ) );
		end.setUint32( 0, 0x06054b50, true );
		end.setUint16( 8, files.length, true );
		end.setUint16( 10, files.length, true );
		end.setUint32( 12, centralSize, true );
		end.setUint32( 16, offset, true );

		var all = parts.concat( central, [ new Uint8Array( end.buffer ) ] );
		var total = all.reduce( function ( n, p ) {
			return n + p.length;
		}, 0 );
		var out = new Uint8Array( total );
		var at = 0;
		all.forEach( function ( p ) {
			out.set( p, at );
			at += p.length;
		} );
		return out;
	}

	return { createZip: createZip, crc32: crc32 };
} ) );
