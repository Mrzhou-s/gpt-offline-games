"""Check the *packaged* type, pictures, PCM and 30 chart variants.
Requires Python, fontTools[brotli], numpy, Pillow, node, and ffmpeg on PATH
(or set FFMPEG to the local binary). No network and no game writes.
"""
from pathlib import Path
from io import BytesIO
import base64, hashlib, json, os, re, shutil, subprocess
import numpy as np
from PIL import Image
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
source = root / 'src/tides'
assets = source / 'assets'
out = root / 'output'
out.mkdir(exist_ok=True)
package = (root / 'index.html').read_bytes()
html = package.decode('utf-8')
report = dict(bytes=len(package),sha256=hashlib.sha256(package).hexdigest())
print('HTML', report['bytes'], report['sha256'])

def check(cond, desc):
    if not cond:
        raise AssertionError(str(desc))

def embedded(f):
    data = f.read_bytes()
    check(package.count(base64.b64encode(data)) == 1, f.name + ': expected exactly one embedded copy')
    return data

# The call below obtains notes from the shipped code, without a test API in the game.
# Compare it with the checked-in sources first, then use only the chart-producing functions.
order = re.search(r'const order = \[([^\]]+)\]', (root/'build.cjs').read_text(encoding='utf8'))[1]
modules = [source/(name+'.js') for name in re.findall(r"'(\w+)'",order)]
files = modules + [source/n for n in ('page.html','style.css','voyage.css')]
cps = set(range(32,127)) | {160}
for f in files:
    txt = f.read_bytes().decode('utf8')
    cps.update(map(ord,txt))
    for part in re.split(r'/\* (?:PICTURES|MUSIC|TYPEFACE|HARBOR(?: LICENSE)?|LICENSE|STYLES|GAME) \*/',txt):
        check(part in html, f.name+' source mismatch')
cps -= {9,10,13,65279}
for f in assets.glob('OFL-*.txt'):
    check(f.read_bytes() in package, f.name)
face = TTFont(BytesIO(embedded(assets/'Harbor.woff2')))
brush = TTFont(BytesIO(embedded(assets/'MaShanZheng.ttf')))
weight = next(a for a in face['fvar'].axes if a.axisTag=='wght')
report['fonts'] = dict(main=len(face.getBestCmap()),required=len(cps),missing=sorted(cps-face.getBestCmap().keys()),
                       title='归潮航记', minWeight=weight.minValue, maxWeight=weight.maxValue)
check(not report['fonts']['missing'],report['fonts'])
check(set(map(ord,'归潮航记')) <= brush.getBestCmap().keys(),'title missing')
check(weight.minValue<=100 and weight.maxValue>=900, report['fonts'])
print('Glyph coverage',report['fonts'])
check(not re.search(r'<(?:script|link|img|audio|video|source)\b[^>]+\b(?:href|src)=["\'](?:https?:|//)',html,re.I),'linked external media')
photos = []
for f in sorted(assets.glob('*.webp')):
    with Image.open(BytesIO(embedded(f))) as image:
        image.load()
        photos.append([f.name,*image.size])
check(len(photos)==29, len(photos))
report['images']=photos
ff = os.environ.get('FFMPEG') or shutil.which('ffmpeg') or next(
    (out/'playwright/tides/tools').rglob('ffmpeg*.exe'),None)
check(ff,'ffmpeg not found')
tracks=['ebb','sails','beacon','letter','wakefire']+['answer'+str(i) for i in range(5)]
check(set(f.stem for f in assets.glob('*.mp3'))==set(tracks),'untracked music')
clips=[]
for song in tracks:
    f = assets/(song+'.mp3')
    data = embedded(f)
    # Seekable input retains the MP3 gapless end; FFmpeg sometimes pads a pipe.
    raw = subprocess.run([str(ff),'-hide_banner','-nostdin','-loglevel','error','-i',str(f),
                   '-map','0:a','-ac','2','-ar','44100','-f','f32le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout
    buf = np.frombuffer(raw,dtype='<f4').reshape(-1,2)
    peak, rms = float(np.abs(buf).max()), np.sqrt(np.mean(buf**2,axis=0))
    check(np.isfinite(buf).all() and .08<peak<1 and np.all(rms>.011), (song, peak, rms))
    sec = len(buf)/44100.
    clips.append(dict(track=song,seconds=round(sec,5),peak=round(peak,4),
              rms=[round(float(v),4) for v in rms],sha256=hashlib.sha256(data).hexdigest()))
    print(song, round(sec,3), 's', 'peak', round(peak,3),'rms', clips[-1]['rms'])
check(len({clip['sha256'] for clip in clips})==10,'duplicate recordings')
report['music']=clips

# All 30 combinations of track, density and player count. No two events can
# occupy a key during a hold; notes stay on the composition's 1/12 beat grid.
node=r"""
const fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('src/tides/'+f+'.js','utf8');
const orch=read('orchestra');
const program=read('score')+'\n'+read('encore')+'\n'+
    orch.slice(orch.indexOf('function scoreChords('),orch.indexOf('function concertNotes('))+
    '\nsetlist.map(song=>({title:song.title,secs:song.duration,tempo:song.tempo,events:song.events,'+
    'variants:[false,true].flatMap(duo=>[0,1,2].map(d=>scoreChords(song,d,duo)))}))';
const series=vm.runInNewContext(program,{round:Math.round,max:Math.max,floor:Math.floor,abs:Math.abs,
 clamp:(x,a,b)=>Math.max(a,Math.min(x,b))},{timeout:4000});
process.stdout.write(JSON.stringify(series))
"""
charts=json.loads(subprocess.check_output(['node','-e',node],cwd=root))
check(len(charts)==5,'setlist')
rows=[]
for clip,chart in zip(clips,charts):
    check(abs(clip['seconds']-chart['secs'])<.01,(clip['seconds'],chart['secs']))
    ticks=set(e[0] for e in chart['events'])
    for idx,notes in enumerate(chart['variants']):
        density=idx%3
        lanes=[-10.]*4
        prev=-1.
        jumps=holds=0
        pairs={}
        spacing=1.
        for q in notes:
            t,k,h=q['at'],q['lane'],q['len']
            tick=(t-.13)*chart['tempo']*.2
            check(abs(tick-round(tick))<1e-5 and round(tick) in ticks, ('orphan',chart['title'],q))
            check(0<=k<=3 and prev<=t and t+h<chart['secs'],q)
            spacing=min(spacing,t-lanes[k])
            check(t-lanes[k]>[.236,.15,.113][density], ('hold collision',idx,q))
            if h>0: holds+=1
            if q['dual']: pairs.setdefault(t,[]).append(k)
            lanes[k]=t+h
            prev=t
        check(all(len(pair)==2 and pair[0]//2!=pair[1]//2 for pair in pairs.values()),('chords',idx))
        check(len(notes)>40 and holds and (idx==0 or pairs),[chart['title'],idx,len(notes),holds,len(pairs)])
        rows.append(dict(title=chart['title'],duo=idx>=3,density=density,
                notes=len(notes),holds=holds,chords=len(pairs),minFreeMs=round(spacing*1000,1)))
    print(chart['title'],len(chart['events']), 'events', [r['notes'] for r in rows[-6:]])
check(len(rows)==30,'variant count')
report['charts']=rows
(out/'offline-assets.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print('OK: packaged sources, fonts, 29 images, 10 recordings, 30 charts')
