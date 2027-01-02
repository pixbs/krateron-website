"""The pixel letters of the game as web fonts, into public/assets. Run it again when words in Japanese, Korean or Chinese
change: a test names what is missing.

    python3 letters/font.py <game> <fusion>

<game>: a folder with `letters.txt`, `letters-big.txt` and `pairs.txt` of version 1.4.0, from crates/kit/sprites of
https://github.com/pixbs/krateron-strategy
<fusion>: the unpacked `fusion-pixel-font-12px-proportional-bdf-v2026.11.10.zip` of
https://github.com/TakWolf/fusion-pixel-font/releases/tag/2026.11.10
sha256 a578bd89ef70f7b17dd8208046de12e70925a4fbda7142242c03de6d8334a275
Needs fonttools and brotli.
"""
import json
import re
import sys
from pathlib import Path

from fontTools.agl import UV2AGL
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = Path(__file__).resolve().parents[1]
UNIT = 100
# Our name of a language, and that of its drawings in Fusion Pixel.
CHARACTERS = {'ja': 'ja', 'ko': 'ko', 'zh-Hans': 'zh_hans', 'zh-Hant': 'zh_tw'}
# These have a drawing of the game too, but among characters without blanks they are as wide as those.
WIDE = '…—“”‘’·'
SIDE = 11
# The game has none of these, the legal pages need them.
SIGNS = {'§': '....../.nnnn./nn..nn/nn..../.nnnn./nn..nn/nn..nn/nn..nn/.nnnn./....nn/nn..nn/.nnnn./......'.split('/'),
         **dict.fromkeys('º°', '..../..../.nn./n..n/n..n/.nn./..../..../..../..../..../..../....'.split('/'))}


def letters(file):
    """Each letter as rows of a text, `.` is free."""
    drawn = {}
    for block in file.read_text('utf8').strip('\n').split('\n\n'):
        head, *rows = block.split('\n')
        name = head.rsplit(' ', 2)[0]
        drawn[' ' if name == 'space' else name] = rows
    return drawn


def pairs(file):
    """How many pixels closer two letters stand, for the small and the big size. The first line that fits holds."""
    sizes = []
    for size in file.read_text('utf8').split('big'):
        closer = {}
        for before, after, by in (line.split(' ') for line in size.splitlines() if line.count(' ') == 2):
            for pair in ((a, b) for a in before for b in after):
                closer.setdefault(pair, int(by))
        sizes.append(closer)
    return sizes


def used(language):
    """The characters of the pages, of the questionnaire and of the interface."""
    text = (ROOT / f'words/{language}.txt').read_text('utf8')
    text += (ROOT / f'src/i18n/{language.lower()}.ts').read_text('utf8')
    text += json.dumps(json.loads((ROOT / 'words/survey.json').read_text('utf8'))[language.lower()], ensure_ascii=False)
    wide = '' if language == 'ko' else WIDE
    return {c for c in text if ord(c) >= 0x2E80 or c in wide}


def fusion(file, wanted):
    """Rows of these characters, 11 wide and 13 high, upright strokes as wide as ours: as the game does it, in
    art/source/letters/characters.py."""
    drawn = {}
    for block in file.read_text('utf8').split('STARTCHAR ')[1:]:
        lines = block.split('\n')
        head = {name: value.split() for name, _, value in (line.partition(' ') for line in lines)}
        character = chr(int(head['ENCODING'][0]))
        if character not in wanted:
            continue
        wide, high, left, low = map(int, head['BBX'])
        assert int(head['DWIDTH'][0]) == SIDE + 1 and left >= 0 and left + wide <= SIDE, f'{character} is wider'
        start = lines.index('BITMAP') + 1
        grid = [[False] * SIDE for _ in range(13)]
        for y, row in enumerate(lines[start:start + high]):
            bits = f'{int(row, 16):0{4 * len(row)}b}'
            for x in range(wide):
                grid[11 - low - high + y][left + x] = bits[x] == '1'
        drawn[character] = [''.join('n' if ink else '.' for ink in row) for row in heavier(grid)]
    missing = wanted - drawn.keys()
    assert not missing, f'{file.name} has no {"".join(sorted(missing))}'
    return drawn


def areas(grid):
    """How many free areas there are, the one outside too."""
    free = {(x, y) for y in range(15) for x in range(SIDE + 2)}
    free -= {(x + 1, y + 1) for y, row in enumerate(grid) for x, ink in enumerate(row) if ink}
    count = 0
    while free:
        count, ends = count + 1, [free.pop()]
        while ends:
            x, y = ends.pop()
            for near in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if near in free:
                    free.remove(near)
                    ends.append(near)
    return count


def heavier(grid):
    """Each upright stroke of 3 pixels or more 2 wide, whole or not at all, where 1 pixel stays free beside it."""
    thin = grid
    for x in range(SIDE):
        column = ''.join('#' if row[x] else ' ' for row in thin)
        y = 0
        for stroke in column.split(' '):
            run, y = range(y, y + len(stroke)), y + len(stroke) + 1
            ink = lambda at, row: 0 <= at < SIDE and grid[row][at]
            is_step = any(2 * sum(ink(x + side, row) for row in run) > len(run) for side in (1, -1))
            if len(run) < 3 or is_step:
                continue
            for near, far in ((x + 1, x + 2), (x - 1, x - 2)):
                if 0 <= near < SIDE and all(ink(near, row) == ink(far, row) for row in run):
                    wider = [[ink or at == near and y in run for at, ink in enumerate(row)] for y, row in enumerate(grid)]
                    if areas(wider) == areas(grid):
                        grid = wider
                        break
    return grid


def twice(rows):
    """Each pixel is four, and the step inside a stair is filled, so that a slant holds together."""
    ink = lambda x, y: 0 <= y < len(rows) and 0 <= x < len(rows[y]) and rows[y][x] != '.'
    def tone(x, y):
        at, row, aside, along = x // 2, y // 2, x % 2 * 2 - 1, y % 2 * 2 - 1
        stair = ink(at + aside, row) and ink(at, row + along) and not ink(at + aside, row + along)
        return ink(at, row) or stair and not ink(at - aside, row) and not ink(at, row - along)
    return [''.join('n' if tone(x, y) else '.' for x in range(2 * len(rows[0]))) for y in range(2 * len(rows))]


def outlines(rows, line):
    """The edges of all pixels that touch, as closed paths around them."""
    on = {(x, y) for y, row in enumerate(rows) for x, c in enumerate(row) if c != '.'}
    edges = {}
    for x, y in on:
        for free, start, end in (((x, y - 1), (x, y), (x + 1, y)), ((x + 1, y), (x + 1, y), (x + 1, y + 1)),
                                 ((x, y + 1), (x + 1, y + 1), (x, y + 1)), ((x - 1, y), (x, y + 1), (x, y))):
            if free not in on:
                edges.setdefault(start, []).append(end)
    paths = []
    while edges:
        path, at, last = [], next(iter(edges)), None
        while not path or at != path[0]:
            path.append(at)
            ways = edges[at]
            # Where two pixels touch by a corner, stay with the same one.
            turn = last and (at[0] - (at[1] - last[1]), at[1] + (at[0] - last[0]))
            way = turn if len(ways) > 1 and turn in ways else ways[0]
            ways.remove(way)
            if not ways:
                del edges[at]
            last, at = at, way
        corner = lambda i: len({path[i - 1][k] == path[i][k] == path[(i + 1) % len(path)][k] for k in (0, 1)} & {True}) == 0
        paths.append([(path[i][0] * UNIT, (line - path[i][1]) * UNIT) for i in range(len(path)) if corner(i)])
    return paths


def build(family, drawn, closer, scale, out):
    high, line = 13 * scale, 11 * scale
    name = lambda c: UV2AGL.get(ord(c), f'uni{ord(c):04X}')
    font = FontBuilder(high * UNIT, isTTF=True)
    font.setupGlyphOrder(['.notdef', *map(name, drawn)])
    # A blank that does not break is a blank.
    font.setupCharacterMap({ord(c): name(c) for c in drawn} | ({0xA0: name(' ')} if ' ' in drawn else {}))
    glyphs, sizes = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': (6 * scale * UNIT, 0)}
    for c, rows in drawn.items():
        pen, paths = TTGlyphPen(None), outlines(rows, line)
        for path in paths:
            pen.moveTo(path[0])
            for spot in path[1:]:
                pen.lineTo(spot)
            pen.closePath()
        glyphs[name(c)] = pen.glyph()
        sizes[name(c)] = ((len(rows[0]) + scale) * UNIT, min((x for path in paths for x, _ in path), default=0))
    font.setupGlyf(glyphs)
    font.setupHorizontalMetrics(sizes)
    font.setupHorizontalHeader(ascent=line * UNIT, descent=(line - high) * UNIT)
    font.setupNameTable({'familyName': family, 'styleName': 'Regular'})
    font.setupOS2(sTypoAscender=line * UNIT, sTypoDescender=(line - high) * UNIT, sTypoLineGap=0, usWinAscent=line * UNIT,
                  usWinDescent=(high - line) * UNIT, sxHeight=6 * scale * UNIT, sCapHeight=9 * scale * UNIT)
    font.setupPost()
    rules = [f'pos {name(a)} {name(b)} {-by * UNIT};' for (a, b), by in closer.items() if a in drawn and b in drawn]
    if rules:
        addOpenTypeFeaturesFromString(font.font, 'feature kern {\n' + '\n'.join(rules) + '\n} kern;')
    font.font.flavor = 'woff2'
    font.save(ROOT / f'public/assets/{out}.woff2')
    print(f'{out}: {len(drawn)} letters, {(ROOT / f"public/assets/{out}.woff2").stat().st_size} bytes')
    return f'{out} {"".join(sorted(drawn))}{chr(0xA0) * (" " in drawn)}\n'


game, folder = map(Path, sys.argv[1:3])
small, big = pairs(game / 'pairs.txt')
bdf = lambda language: folder / f'fusion-pixel-12px-proportional-{CHARACTERS[language]}.bdf'
spoken = [language for language in CHARACTERS if (ROOT / f'words/{language}.txt').exists()]
# How these languages call themselves stands in the list of languages on every page.
names = {}
for language in spoken:
    own = re.search(r'^language: (.+)$', (ROOT / f'words/{language}.txt').read_text('utf8'), re.M)[1]
    names |= fusion(bdf(language), set(own))
# For the test: what each font can write.
can = build('Krateron', letters(game / 'letters.txt') | SIGNS | names, small, 1, 'krateron')
can += build('Krateron Big', letters(game / 'letters-big.txt'), big, 2, 'krateron-big')
for language in spoken:
    own = dict(sorted(fusion(bdf(language), used(language)).items()))
    can += build(f'Krateron {language}', own, {}, 1, f'krateron-{language}')
    can += build(f'Krateron Big {language}', {c: twice(rows) for c, rows in own.items()}, {}, 2, f'krateron-big-{language}')
(ROOT / 'letters/can.txt').write_text(can, 'utf8', newline='\n')
