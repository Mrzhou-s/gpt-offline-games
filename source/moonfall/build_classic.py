"""Compile the offline single-page game (Python standard library only)."""
from pathlib import Path
import re,random,base64
here=Path(__file__).resolve().parent
src=here/'src'
def read(name):return (src/name).read_text('utf-8')
def uri(mt,b):return 'data:'+mt+';base64,'+base64.b64encode(b).decode('ascii')
def tex():
    rng=random.Random(325)
    mesh=[[(x*14+rng.randint(-6,6),y*10+rng.randint(-4,4)) for x in range(-1,12)] for y in range(-1,11)]
    shapes=[]
    for i in range(len(mesh)-1):
        for j in range(len(mesh[i])-1):
            a,b,c,d=mesh[i][j],mesh[i][j+1],mesh[i+1][j],mesh[i+1][j+1]
            for tri in [(a,b,d),(a,c,d)]:
                pts=' '.join('%d,%d'%q for q in tri)
                fill=rng.choice(['#fff9d9','#ffcf55','#381601','#210e01','#ee9e12'])
                shapes.append(f'<polygon points="{pts}" fill="{fill}" opacity="{rng.uniform(.07,.63):.2f}"/>')
    return ''.join(shapes)
html=re.sub(r'@([a-z]+)',lambda m:f'<svg class="ic" aria-hidden="true"><use href="#i-{m[1]}"></use></svg>',read('layout.html'))
html=html.replace('__CSS__',read('styles.css')).replace('__ENGINE__',read('engine.js')).replace('__APP__','(()=>{\n'+read('render.js')+'\n'+read('app.js')+'\n})();')
svg=read('craft.svg').replace('__FOIL__',tex())
html=html.replace('__SHIP__',uri('image/svg+xml',svg.encode()))
for name in ['stars','terrain','earth']:html=html.replace('__'+name.upper()+'__',uri('image/webp',(src/(name+'.webp')).read_bytes()))
assert not re.search(r'__[A-Z]+__',html)
# Keep the distribution terms with standalone downloads, without changing gameplay.
terms=(here/'LICENSE').read_text('utf-8').strip()
assert '--' not in terms
html+='\n<!--\n'+terms+'\n-->\n'
(here/'archives'/'classic.html').write_text(html,'utf-8');print('Built archives/classic.html:',len(html.encode()),'bytes')

