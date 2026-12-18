'use strict';

const assert = require( 'node:assert/strict' );
const R = require( '../assets/js/renderer.js' );
const S = require( '../assets/js/studio.js' );

let count = 0;
function test( name, fn ) {
	fn();
	count++;
	console.log( '  ok  ' + name );
}

// 10 units per character, so widths are easy to reason about.
const measure = ( s ) => s.length * 10;

test( 'wrapLines breaks at spaces and keeps every word', () => {
	const lines = R.wrapLines( measure, 'bir iki üç dört beş altı', 100 );
	assert.deepEqual( lines, [ 'bir iki üç', 'dört beş', 'altı' ] );
	assert.equal( lines.join( ' ' ), 'bir iki üç dört beş altı' );
} );

test( 'wrapLines breaks after a hyphen before a letter, not before a digit', () => {
	assert.deepEqual( R.wrapLines( measure, 'aaaaaa-bbbbbb', 70 ), [ 'aaaaaa-', 'bbbbbb' ] );
	assert.deepEqual( R.wrapLines( measure, 'aaaaaa-1234567', 100 ), [ 'aaaaaa-123', '4567' ] );
} );

test( 'wrapLines breaks a word that is wider than the line', () => {
	assert.deepEqual( R.wrapLines( measure, 'abcdefghijkl', 50 ), [ 'abcde', 'fghij', 'kl' ] );
	assert.deepEqual( R.wrapLines( measure, 'ab cdefghijkl', 50 ), [ 'ab', 'cdefg', 'hijkl' ] );
} );

test( 'wrapLines collapses white space and handles empty text', () => {
	assert.deepEqual( R.wrapLines( measure, '  a \n\n b  ', 100 ), [ 'a b' ] );
	assert.deepEqual( R.wrapLines( measure, '   ', 100 ), [] );
} );

test( 'fitText shrinks in steps until the text fits, never below the minimum', () => {
	const text = 'kelime '.repeat( 40 ).trim();
	const r = R.fitText( { text, size: 40, min: 20, step: 2, width: 400, lineHeight: 1.5, maxHeight: 300, measureFor: ( fs ) => ( s ) => s.length * fs * 0.25 } );
	assert.ok( r.size < 40 && r.size >= 20 && r.height <= 301 && ! r.overflow, JSON.stringify( [ r.size, r.height ] ) );
	const tiny = R.fitText( { text, size: 40, min: 30, step: 2, width: 100, lineHeight: 1.5, maxHeight: 60, measureFor: ( fs ) => ( s ) => s.length * fs * 0.25 } );
	assert.equal( tiny.size, 30 );
	assert.ok( tiny.overflow && tiny.lines.length === 1 );
} );

test( 'fitText honours the glyph overhang like the original autofit', () => {
	const base = { text: 'kısa', size: 62, min: 34, step: 1.5, width: 900, lineHeight: 1.15, maxHeight: 440, measureFor: () => () => 100 };
	assert.equal( R.fitText( base ).size, 62 );
	const r = R.fitText( Object.assign( {}, base, { extra: ( fs ) => fs * 0.0645 } ) );
	assert.ok( r.size < 62 && r.size >= 34 );
} );

test( 'cropRect keeps a 4:5 crop at the chosen focus', () => {
	assert.deepEqual( R.cropRect( 1344, 768, 'center' ), { x: 365, y: 0, w: 614, h: 768 } );
	assert.deepEqual( R.cropRect( 1344, 768, 'left' ), { x: 0, y: 0, w: 614, h: 768 } );
	assert.deepEqual( R.cropRect( 1344, 768, 'right' ), { x: 730, y: 0, w: 614, h: 768 } );
	assert.deepEqual( R.cropRect( 1000, 2000, 'top' ), { x: 0, y: 0, w: 1000, h: 1250 } );
	assert.deepEqual( R.cropRect( 1000, 2000, 'bottom' ), { x: 0, y: 750, w: 1000, h: 1250 } );
	assert.deepEqual( R.cropRect( 800, 1000, 'bogus' ), { x: 0, y: 0, w: 800, h: 1000 } );
} );

const para = ( n, tag ) => ( tag + ' ' ).repeat( Math.ceil( n / ( tag.length + 1 ) ) ).slice( 0, n ).trim();

test( 'extractSpots takes 250-500 character paragraphs word for word', () => {
	const ok = para( 300, 'kelime' );
	const spots = S.extractSpots( [ 'Kısa ara başlık', 'Fotoğraf: ' + para( 300, 'foto' ), ok, ok, para( 100, 'kisa' ) + '.' ] );
	assert.deepEqual( spots, [ ok ] );
} );

test( 'extractSpots builds sentence groups from long paragraphs and caps the list', () => {
	const sentence = para( 140, 'cumle' ) + '.';
	const long = [ sentence, sentence, sentence, sentence ].join( ' ' );
	const spots = S.extractSpots( [ long ] );
	assert.ok( spots.length >= 1 && spots.every( ( s ) => s.length >= 250 && s.length <= 500 && long.includes( s ) ) );
	const many = [];
	for ( let i = 0; i < 20; i++ ) {
		many.push( para( 260, 'p' + i + 'x' ) );
	}
	assert.equal( S.extractSpots( many ).length, 12 );
} );

test( 'extractSpots puts the strongest passages first and drops overlapping ones', () => {
	const plain = para( 380, 'duz' ) + '.';
	const link = 'Ayrıntılar için https://ornek.com/bir/iki adresine bakın ' + para( 300, 'baglanti' ) + '.';
	const quoted = '“' + para( 380, 'soz' ) + '.”';
	const spots = S.extractSpots( [ plain, plain.replace( /duz/g, 'orta' ), link, quoted, plain.replace( /duz/g, 'son' ) ] );
	assert.equal( spots[ 0 ], quoted, 'quoted speech wins' );
	assert.equal( spots[ spots.length - 1 ], link, 'a link-heavy passage is last' );
	const sentence = para( 140, 'cumle' ) + '.';
	const long = [ sentence, sentence + 'x', sentence + 'y', sentence + 'z' ].join( ' ' );
	const groups = S.extractSpots( [ long ] );
	assert.ok( groups.length >= 1 && groups.length <= 2 && ( groups.length === 1 || ! groups[ 1 ].includes( groups[ 0 ].slice( 0, 30 ) ) ), 'groups from one paragraph do not overlap' );
	assert.ok( S.scoreSpot( quoted, 3, 5, true ) > S.scoreSpot( plain, 3, 5, true ) );
} );

test( 'matchCategory maps post categories to template categories', () => {
	const cats = [ { slug: 'yazmalar' }, { slug: 'haber-yorum' }, { slug: 'tercumeler' } ];
	assert.equal( S.matchCategory( [ 'Genel', 'Tercümeler' ], cats ), 2 );
	assert.equal( S.matchCategory( [ 'Haber' ], cats ), 1 );
	assert.equal( S.matchCategory( [ 'Başka' ], cats ), 0 );
	assert.equal( S.matchCategory( [], cats ), 0 );
} );


test( 'normLook fills in the defaults', () => {
	assert.deepEqual( R.normLook( {} ), R.LOOK_DEFAULTS );
	assert.equal( R.normLook( { dim: 50 } ).dim, 50 );
	assert.equal( R.normLook( { dim: 'x' } ).dim, 100 );
} );

test( 'cover heights and crop ratios follow the format', () => {
	assert.equal( R.coverHeight( 1080 ), 1080 );
	assert.equal( R.coverHeight( 1920 ), 1920 );
	assert.equal( R.coverHeight( 777 ), 1350 );
	const sq = R.cropRect( 4000, 3000, { fx: 0.5, fy: 0.5, h: 1080 } );
	assert.equal( sq.w, sq.h, 'square crop' );
	const st = R.cropRect( 4000, 3000, { h: 1920 } );
	assert.ok( Math.abs( st.w / st.h - 1080 / 1920 ) < 0.01, 'story crop ratio' );
	const p = R.cropRect( 4000, 3000, 'center' );
	assert.ok( Math.abs( p.w / p.h - 0.8 ) < 0.01, 'default crop stays 4:5' );
} );

console.log( count + ' renderer tests passed.' );
