'use strict';

const assert = require( 'node:assert/strict' );
const { slugify, shortenTitle } = require( '../assets/js/studio.js' );

let count = 0;
function test( name, fn ) {
	fn();
	count++;
	console.log( '  ok  ' + name );
}

test( 'slugify turns Turkish letters into ASCII', () => {
	assert.equal( slugify( 'Kumandadan Sığınağa: Rusya, Ukrayna' ), 'kumandadan-siginaga-rusya-ukrayna' );
	assert.equal( slugify( 'ÇĞİÖŞÜ çğıöşü âîû' ), 'cgiosu-cgiosu-aiu' );
	assert.equal( slugify( 'İstanbul' ), 'istanbul' );
} );

test( 'slugify falls back and truncates at a word boundary', () => {
	assert.equal( slugify( '???' ), 'gorsel' );
	assert.equal( slugify( 'bir iki uc dort bes', 12 ), 'bir-iki-uc' );
	assert.equal( slugify( 'uzunuzunuzunuzun', 6 ), 'uzunuz' );
} );

test( 'shortenTitle keeps short titles and cuts long ones at a word', () => {
	assert.equal( shortenTitle( '  Kısa   başlık ' ), 'Kısa başlık' );
	const long = 'Kumandadan Sığınağa: Rusya, Ukrayna ve Silahlanan Avrupa’da Çocukluğun Militarizasyonu';
	const out = shortenTitle( long );
	assert.ok( out.endsWith( '…' ) && out.length <= 64, out );
	assert.ok( long.startsWith( out.slice( 0, -1 ) ) );
	assert.equal( shortenTitle( 'tekkelimeuzunuzunuzun', 8 ), 'tekkeli…' );
} );

console.log( count + ' studio tests passed.' );
