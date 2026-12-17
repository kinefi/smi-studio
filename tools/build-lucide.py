#!/usr/bin/env python3
"""Builds includes/lucide-icons.php from the lucide-static npm package (ISC licence).

Usage: npm pack lucide-static && tar xzf lucide-static-*.tgz && python3 tools/build-lucide.py package
Every shape is converted to SVG path data, because the renderer draws icons with Path2D.
"""
import json, re, sys, os

NAMES = """
pen-tool pen feather quote text-quote message-square message-circle messages-square mic megaphone radio newspaper
book book-open book-open-text library bookmark scroll-text file-text notebook-pen graduation-cap languages
globe map map-pin landmark building flag compass users user user-round heart star lightbulb sparkles flame
zap trophy award crown gem shield scale gavel handshake hand-heart church scroll layers layout-grid
list-ordered tags tag folder archive history clock calendar hourglass camera image film clapperboard tv music headphones
podcast video theater palette brush paintbrush microscope flask-conical atom brain leaf tree-pine sun moon cloud
mountain waves anchor ship plane train-front car bike coffee utensils wheat apple briefcase coins wallet shopping-bag
newspaper rss link share-2 mail bell eye search telescope puzzle target rocket swords
""".split()

def n(v):
    s = ('%.4f' % float(v)).rstrip('0').rstrip('.')
    return s if s not in ('', '-0') else '0'

def shape(tag, a):
    g = lambda k, d='0': float(a.get(k, d))
    if tag == 'path':
        return a['d']
    if tag == 'circle':
        cx, cy, r = g('cx'), g('cy'), g('r')
        return 'M%s %sa%s %s 0 1 1 %s 0a%s %s 0 1 1 %s 0' % (n(cx - r), n(cy), n(r), n(r), n(2 * r), n(r), n(r), n(-2 * r))
    if tag == 'ellipse':
        cx, cy, rx, ry = g('cx'), g('cy'), g('rx'), g('ry')
        return 'M%s %sa%s %s 0 1 1 %s 0a%s %s 0 1 1 %s 0' % (n(cx - rx), n(cy), n(rx), n(ry), n(2 * rx), n(rx), n(ry), n(-2 * rx))
    if tag == 'line':
        return 'M%s %sL%s %s' % (n(g('x1')), n(g('y1')), n(g('x2')), n(g('y2')))
    if tag in ('polyline', 'polygon'):
        pts = re.findall(r'-?[\d.]+', a['points'])
        pairs = [(pts[i], pts[i + 1]) for i in range(0, len(pts) - 1, 2)]
        d = 'M' + 'L'.join('%s %s' % p for p in pairs)
        return d + ('Z' if tag == 'polygon' else '')
    if tag == 'rect':
        x, y, w, h = g('x'), g('y'), g('width'), g('height')
        rx = g('rx', a.get('ry', '0')); ry = g('ry', a.get('rx', '0'))
        rx, ry = min(rx, w / 2), min(ry, h / 2)
        if rx == 0 and ry == 0:
            return 'M%s %sH%sV%sH%sZ' % (n(x), n(y), n(x + w), n(y + h), n(x))
        return ('M%s %sH%sa%s %s 0 0 1 %s %sV%sa%s %s 0 0 1 %s %sH%sa%s %s 0 0 1 %s %sV%sa%s %s 0 0 1 %s %sZ' %
                (n(x + rx), n(y), n(x + w - rx), n(rx), n(ry), n(rx), n(ry), n(y + h - ry), n(rx), n(ry), n(-rx), n(ry),
                 n(x + rx), n(rx), n(ry), n(-rx), n(-ry), n(y + ry), n(rx), n(ry), n(rx), n(-ry)))
    raise SystemExit('unsupported shape ' + tag)

src = sys.argv[1] if len(sys.argv) > 1 else 'package'
nodes = json.load(open(os.path.join(src, 'icon-nodes.json')))
seen, out = set(), []
for name in NAMES:
    if name in seen:
        continue
    seen.add(name)
    if name not in nodes:
        print('skipped (not in package):', name)
        continue
    out.append((name, [shape(t, a) for t, a in nodes[name]]))
out.sort()
lines = ['<?php', '', 'declare(strict_types=1);', '', '/**', ' * Lucide icons (https://lucide.dev, ISC licence, see assets/icons-LICENSE.txt), converted to path data by', ' * tools/build-lucide.py. Do not edit by hand.', ' */', '', 'if ( ! defined( \'ABSPATH\' ) ) {', '\texit;', '}', '', 'return [']
for name, paths in out:
    lines.append("\t'%s' => [ %s ]," % (name, ', '.join("'%s'" % p.replace("'", "\\'") for p in paths)))
lines += ['];', '']
open('includes/lucide-icons.php', 'w', encoding='utf-8').write('\n'.join(lines))
import shutil; shutil.copy(os.path.join(src, 'LICENSE'), 'assets/icons-LICENSE.txt')
print(len(out), 'icons')
