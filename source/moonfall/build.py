"""Assemble the offline, self-contained 3-D flight deck and its classic mode."""
from pathlib import Path
import base64,html,re,runpy,json
here=Path(__file__).resolve().parent
runpy.run_path(str(here/'build_classic.py'))
o=here/'orbit'
def read(name):return (o/name).read_text('utf-8')
def picture(p):return 'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode('ascii')
classic=(here/'archives'/'classic.html').read_text('utf-8')
icon=re.search('<link rel="icon"[^>]*>',classic)[0]
symbols=read('vendor/icons.svg').split('<defs>',1)[1].split('</defs>',1)[0]
symbols+='''<symbol id="i-orbit" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="12" ry="3.5" transform="rotate(-33 12 12)"/><circle cx="19" cy="4.5" r="1.8" fill="currentColor"/></symbol><symbol id="i-settings" viewBox="0 0 24 24"><path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></symbol><symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.6 1.6m10.8 10.8L19 19M5 19l1.6-1.6M17.4 6.6 19 5"/></symbol>'''
logo=classic.split('<div class="brand">',1)[1].split('<strong>',1)[0]
classic=classic.replace('<div class="brand">'+logo+'<strong>泊月</strong><span>MOONFALL</span></div>', '<button style="color:#ffab78;padding:0 6px;font-size:14px" onclick="parent.postMessage(\'moonfall:exit\',\'*\')">‹ 返回 3D</button>')
classic=classic.replace('controls();paint(performance.now());requestAnimationFrame(loop);','controls();paint(performance.now());requestAnimationFrame(loop);/* open-test */')
template=re.sub(r'__ICONS__.*?</defs>', '__ICONS__</defs>', read('index.tpl'), flags=re.S)
page=re.sub(r'@([a-z]+)',lambda m:f'<svg class="ic" aria-hidden="true"><use href="#i-{m[1]}"></use></svg>',template)
assert set(re.findall(r'href="#i-([a-z]+)"',page))<=set(re.findall(r'id="i-([a-z]+)"',symbols))
def dataset(name):return json.loads((here/'checks'/name).read_text('utf-8'))
case_data=dataset('rescues.json')
marks=[s['marks'] for s in dataset('rescue-audit.json')['scenes']]
assert len(case_data)==len(set((e['site'],e['trigger']) for e in case_data))==32
assert sum('second' in e for e in case_data)==5
for e in case_data:
    assert marks[e['site']][e['trigger']//30]==('N' if 'second' in e else 'R')
archive=json.dumps(dict(cases=case_data,marks=marks),ensure_ascii=True,separators=(',',':')).replace('<',r'\u003c')
code='const FlightArchive='+archive+';\n'+'\n'.join(read(name+'.js') for name in ['sim','record','stages','trials','models','quality','tide','renderer','app','hud','archive','panels','twin','academy','navigation','continuum','explore','tour','sectors','ground','vehicle','surface','sortie','rover','cinema','school','controls'])
code='/*!\n'+read('vendor/LICENSES.txt')+'\n*/\n'+read('vendor/geometry.js')+'\n(()=>{\n\'use strict\';\n'+code+'\n})();'
page=page.replace('__ICON__',icon).replace('__ICONS__',symbols).replace('__LOGO__',logo).replace('__STYLE__',read('theme.css')+read('twin.css')+read('academy.css')+read('tour.css')+read('horizon.css')+read('rover.css')).replace('__CODE__',code)
page=page.replace('__OLD__',html.escape(classic,quote=False)).replace('__RELIEF__',picture(o/'regolith.webp'))
for name in ['stars','earth']:page=page.replace('__'+name.upper()+'__',picture(o/'galaxy.webp' if name=='stars' else here/'src'/'earth.webp'))
# Inert until the first tour: no atlas decode or GPU allocation on the landing screen.
page=page.replace('</body>', '<template id="tourData">'+picture(o/'moon.webp')+'|'+picture(o/'atlas.webp')+'</template></body>')
placeholders=set(re.findall(r'__[A-Z]+__',template))
unresolved=[name for name in placeholders if name in page]
assert not unresolved, f'Unresolved template tokens: {unresolved}'
assert '/* open-test */' in classic
# Keep the distribution terms with standalone downloads, without changing gameplay.
terms=(here/'LICENSE').read_text('utf-8').strip()
assert '--' not in terms
page+='\n<!--\n'+terms+'\n-->\n'
(here/'index.html').write_bytes(page.encode('utf-8'))
print('Built index.html:',(here/'index.html').stat().st_size,'bytes')
