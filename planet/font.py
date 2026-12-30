# The pixel letters of the game as two web fonts: font.py <krateron-strategy> <public/assets>
import sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.agl import UV2AGL
U=100
def read(path):
    out={}
    for block in open(path,encoding='utf-8').read().strip('\n').split('\n\n'):
        rows=block.split('\n'); name,w,h=rows[0].rsplit(' ',2)
        out[' ' if name=='space' else name]=[r for r in rows[1:]]
        assert len(rows)-1==int(h) and all(len(r)==int(w) for r in rows[1:]),name
    return out
# The game has no §, the legal pages need one.
SECTION = '....../.nnnn./nn..nn/nn..../.nnnn./nn..nn/nn..nn/nn..nn/.nnnn./....nn/nn..nn/.nnnn./......'.split('/')
def contours(rows,base):
    on={(x,y) for y,r in enumerate(rows) for x,c in enumerate(r) if c!='.'}
    edges={}
    def add(a,b): edges.setdefault(a,[]).append(b)
    for x,y in on:
        if (x,y-1) not in on: add((x,y),(x+1,y))
        if (x+1,y) not in on: add((x+1,y),(x+1,y+1))
        if (x,y+1) not in on: add((x+1,y+1),(x,y+1))
        if (x-1,y) not in on: add((x,y+1),(x,y))
    res=[]
    while edges:
        start=next(iter(edges)); path=[start]; cur=start; last=None
        while True:
            nx=edges[cur]
            if len(nx)>1 and last:
                dx,dy=cur[0]-last[0],cur[1]-last[1]
                # keep to the same pixel: turn right (screen, clockwise)
                want=(cur[0]-dy,cur[1]+dx)
                n=want if want in nx else nx[0]
            else: n=nx[0]
            nx.remove(n)
            if not nx: del edges[cur]
            last,cur=cur,n
            if cur==start: break
            path.append(cur)
        p=[q for i,q in enumerate(path) if not ((path[i-1][0]==q[0]==path[(i+1)%len(path)][0]) or (path[i-1][1]==q[1]==path[(i+1)%len(path)][1]))]
        res.append([(x*U,(base-y)*U) for x,y in p])
    return res
def build(src,family,base,gap,out):
    L=read(src); h=len(L['A'])
    if h==13: L['§']=SECTION
    names={c:UV2AGL.get(ord(c),'uni%04X'%ord(c)) for c in L}
    order=['.notdef']+[names[c] for c in L]
    fb=FontBuilder(h*U,isTTF=True); fb.setupGlyphOrder(order)
    cmap={ord(c):names[c] for c in L}; cmap[0xA0]=names[' ']
    for a,b in {0x2019:"'",0x2018:"'",0x201C:'"',0x201D:'"'}.items(): cmap[a]=names[b]
    fb.setupCharacterMap(cmap)
    g={'.notdef':TTGlyphPen(None).glyph()}; m={'.notdef':(6*U,0)}
    for c,rows in L.items():
        pen=TTGlyphPen(None)
        cs=contours(rows,base)
        for p in cs:
            pen.moveTo(p[0]); [pen.lineTo(q) for q in p[1:]]; pen.closePath()
        g[names[c]]=pen.glyph()
        m[names[c]]=((len(rows[0])+gap)*U,min([x for p in cs for x,_ in p],default=0))
    fb.setupGlyf(g); fb.setupHorizontalMetrics(m)
    fb.setupHorizontalHeader(ascent=base*U,descent=(base-h)*U)
    fb.setupNameTable({'familyName':family,'styleName':'Regular'})
    fb.setupOS2(sTypoAscender=base*U,sTypoDescender=(base-h)*U,sTypoLineGap=0,usWinAscent=base*U,usWinDescent=(h-base)*U,sxHeight=(6 if h==13 else 12)*U,sCapHeight=(9 if h==13 else 18)*U)
    fb.setupPost(); fb.font.flavor='woff2'; fb.save(out)
# In: the letters of the game. Needs fonttools and brotli.
game, out = sys.argv[1], sys.argv[2]
build(f'{game}/crates/kit/sprites/letters.txt', 'Krateron', 11, 1, f'{out}/krateron.woff2')
build(f'{game}/crates/kit/sprites/letters-big.txt', 'Krateron Big', 22, 2, f'{out}/krateron-big.woff2')
