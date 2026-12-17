'use strict';

const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const os = require( 'node:os' );
const path = require( 'node:path' );
const { execFileSync } = require( 'node:child_process' );
const { createZip, crc32 } = require( '../assets/js/zip.js' );

let count = 0;
function test( name, fn ) {
	fn();
	count++;
	console.log( '  ok  ' + name );
}

test( 'crc32 matches the standard check value', () => {
	assert.equal( crc32( new TextEncoder().encode( '123456789' ) ), 0xCBF43926 );
} );

test( 'the archive reads back correctly (central directory, names, sizes, data)', () => {
	const a = new Uint8Array( [ 1, 2, 3, 4, 5, 250, 251 ] );
	const b = new TextEncoder().encode( 'şğüİ içerik' );
	const zip = createZip( [ { name: '01_kapak.png', data: a }, { name: 'türkçe-02_spot.png', data: b } ], new Date( 2026, 11, 17, 4, 30, 10 ) );
	const v = new DataView( zip.buffer );
	const eocd = zip.length - 22;
	assert.equal( v.getUint32( eocd, true ), 0x06054b50 );
	assert.equal( v.getUint16( eocd + 10, true ), 2 );

	let p = v.getUint32( eocd + 16, true );
	const seen = [];
	for ( let i = 0; i < 2; i++ ) {
		assert.equal( v.getUint32( p, true ), 0x02014b50 );
		const crc = v.getUint32( p + 16, true );
		const size = v.getUint32( p + 24, true );
		const nameLen = v.getUint16( p + 28, true );
		const local = v.getUint32( p + 42, true );
		const name = new TextDecoder().decode( zip.slice( p + 46, p + 46 + nameLen ) );
		assert.equal( v.getUint32( local, true ), 0x04034b50 );
		const dataAt = local + 30 + v.getUint16( local + 26, true );
		const data = zip.slice( dataAt, dataAt + size );
		assert.equal( crc32( data ), crc );
		seen.push( [ name, Array.from( data ) ] );
		p += 46 + nameLen;
	}
	assert.deepEqual( seen, [ [ '01_kapak.png', Array.from( a ) ], [ 'türkçe-02_spot.png', Array.from( b ) ] ] );
} );

test( 'unzip accepts the archive when it is installed', () => {
	let unzip = true;
	try {
		execFileSync( 'unzip', [ '-v' ], { stdio: 'ignore' } );
	} catch ( e ) {
		unzip = false;
	}
	if ( ! unzip ) {
		return;
	}
	const dir = fs.mkdtempSync( path.join( os.tmpdir(), 'smi-zip-' ) );
	const file = path.join( dir, 'a.zip' );
	fs.writeFileSync( file, createZip( [ { name: '01_kapak.png', data: new Uint8Array( 1000 ).fill( 7 ) } ] ) );
	assert.match( execFileSync( 'unzip', [ '-t', file ] ).toString(), /No errors detected/ );
	fs.rmSync( dir, { recursive: true } );
} );

console.log( count + ' zip tests passed.' );
