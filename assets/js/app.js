/**
 * SMI Studio admin interface: pick a post (or fill in by hand), preview the cover and quote cards, download PNGs.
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
		catIdx: 0, title: '', author: cfg.byline || '', odak: 'center',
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
	ui.photoInfo = el( 'p', { 'class': 'smi-hint' } );
	ui.logoFile = el( 'input', { type: 'file', accept: 'image/*' } );
	ui.candidates = el( 'ol', { 'class': 'smi-candidates' } );
	ui.spots = el( 'div', { 'class': 'smi-spots' } );
	ui.tabs = el( 'div', { 'class': 'smi-tabs', role: 'tablist' } );
	ui.canvas = el( 'canvas', { 'class': 'smi-canvas' } );
	ui.note = el( 'p', { 'class': 'smi-note', role: 'status' } );
	ui.dlOne = el( 'button', { type: 'button', 'class': 'button button-primary', text: t( 'downloadThis' ) } );
	ui.dlAll = el( 'button', { type: 'button', 'class': 'button', text: t( 'downloadAll' ) } );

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
		el( 'div', { 'class': 'smi-field' }, [ el( 'span', { 'class': 'smi-label', text: t( 'focus' ) } ), ui.odak ] ),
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
		ui.note,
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
		} );
		ui.cats.appendChild( el( 'label', { 'class': 'smi-cat' }, [
			input,
			el( 'span', { 'class': 'smi-swatch', style: 'background:' + cat.color + ';border-color:' + cat.accent } ),
			cat.name
		] ) );
	} );

	/* Focus buttons */
	[ [ 'center', 'focusCenter' ], [ 'top', 'focusTop' ], [ 'bottom', 'focusBottom' ], [ 'left', 'focusLeft' ], [ 'right', 'focusRight' ] ].forEach( function ( o ) {
		var b = el( 'button', { type: 'button', 'class': 'button' + ( o[ 0 ] === 'center' ? ' is-active' : '' ), 'data-odak': o[ 0 ], text: t( o[ 1 ] ) } );
		b.addEventListener( 'click', function () {
			state.odak = o[ 0 ];
			Array.prototype.forEach.call( ui.odak.children, function ( c ) {
				c.classList.toggle( 'is-active', c === b );
			} );
			preparePhoto();
		} );
		ui.odak.appendChild( b );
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

	var searchTimer = 0;
	ui.search.addEventListener( 'input', function () {
		clearTimeout( searchTimer );
		var q = ui.search.value.trim();
		if ( q.length < 2 ) {
			ui.results.textContent = '';
			return;
		}
		searchTimer = setTimeout( function () {
			rest( 'posts?context=edit&status=any&per_page=8&_fields=id,title,date&search=' + encodeURIComponent( q ) ).then( function ( posts ) {
				ui.results.textContent = '';
				if ( ! posts.length ) {
					ui.results.appendChild( el( 'li', { text: t( 'noResults' ) } ) );
				}
				posts.forEach( function ( p ) {
					var b = el( 'button', { type: 'button', 'class': 'button-link', text: ( p.title && ( p.title.raw || p.title.rendered ) ) || ( '#' + p.id ) } );
					b.addEventListener( 'click', function () {
						ui.results.textContent = '';
						loadPost( p.id );
					} );
					ui.results.appendChild( el( 'li', {}, [ b ] ) );
				} );
			} ).catch( function () {
				ui.status.textContent = t( 'searchError' );
			} );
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
			var emb = p._embedded || {};
			var cats = ( emb[ 'wp:term' ] && emb[ 'wp:term' ][ 0 ] ) || [];
			var media = emb[ 'wp:featuredmedia' ] && emb[ 'wp:featuredmedia' ][ 0 ];
			state.post = p.id;
			state.title = ( p.title && ( p.title.raw || p.title.rendered ) ) || '';
			state.author = ( emb.author && emb.author[ 0 ] && emb.author[ 0 ].name ) || cfg.byline;
			state.catIdx = S.matchCategory( cats.map( function ( c ) {
				return c.name;
			} ), cfg.categories );
			state.candidates = S.extractSpots( paragraphsOf( ( p.content && p.content.rendered ) || '' ) );
			state.spots = [ '', '', '' ];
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
			return preparePhoto();
		} );
	}

	var prepared = null;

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
				var res = R.preparePhoto( state.photo, state.odak );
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
			state.logo = null;
			schedule();
			return;
		}
		R.loadImage( URL.createObjectURL( f ), false ).then( function ( img ) {
			state.logo = img;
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
		} else {
			base.spot = activeSpots()[ index - 1 ];
			base.shortTitle = S.shortenTitle( base.title );
			base.frameMask = frameMask;
		}
		return base;
	}

	function drawInto( canvas, index ) {
		var total = 1 + activeSpots().length;
		return index === 0 ? R.renderCover( canvas, data( 'cover', 0, total ) ) : R.renderSpot( canvas, data( 'spot', index, total ) );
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
		var res = drawInto( ui.canvas, state.tab );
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
			R.ensureFonts( state.title + ' ' + state.spots.join( ' ' ) + ' ' + state.author + ' ' + cfg.brand ).then( draw );
		}, 120 );
	}

	/* ---------- Download ---------- */

	function fileName( index ) {
		var base = S.slugify( state.title || 'gorsel', 60 );
		var num = ( index < 9 ? '0' : '' ) + ( index + 1 );
		return base + '-' + num + ( index === 0 ? '_kapak' : '_spot' ) + '.png';
	}

	function save( index ) {
		var canvas = document.createElement( 'canvas' );
		return R.ensureFonts( state.title + ' ' + state.spots.join( ' ' ) ).then( function () {
			drawInto( canvas, index );
			return new Promise( function ( resolve, reject ) {
				canvas.toBlob( function ( blob ) {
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
				}, 'image/png' );
			} );
		} ).catch( function () {
			ui.note.textContent = t( 'saveError' );
		} );
	}

	ui.dlOne.addEventListener( 'click', function () {
		save( state.tab );
	} );

	ui.dlAll.addEventListener( 'click', function () {
		var n = 1 + activeSpots().length;
		var chain = Promise.resolve();
		for ( var i = 0; i < n; i++ ) {
			( function ( k ) {
				chain = chain.then( function () {
					return save( k );
				} ).then( function () {
					return new Promise( function ( r ) {
						setTimeout( r, 400 );
					} );
				} );
			}( i ) );
		}
	} );

	/* ---------- Start ---------- */

	ui.author.value = state.author;
	R.loadImage( cfg.urls.mask, false ).then( function ( img ) {
		frameMask = img;
		schedule();
	} ).catch( function () {
		schedule();
	} );
	syncSpots();
	schedule();

	if ( cfg.initialPost ) {
		loadPost( cfg.initialPost );
	}
}() );
