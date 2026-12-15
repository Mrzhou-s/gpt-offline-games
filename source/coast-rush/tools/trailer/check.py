"""Full decode, timing, signal and picture checks on the deliverables."""
from finish import ff, out, dest, plan, Image, np, json, Path, subprocess
import re,hashlib
def test(movie,fps,w,h):
    total=fps*60
    data=movie.read_bytes()[:131072]
    assert data.find(b'moov')>0 and (data.find(b'mdat')<0 or data.find(b'moov')<data.find(b'mdat'))
    folder=out/('check-'+str(fps))
    folder.mkdir(exist_ok=True)
    samples=[round((s['start']*.485+s['end']*.515)*fps) for s in plan]
    selected='+'.join('eq(n\\,'+str(n)+')' for n in samples)
    graph='blackdetect=d=0.16:pix_th=0.055,freezedetect=n=-55dB:d=0.33,showinfo,select='+selected+',scale=850:-2'
    args=[ff,'-nostdin','-y','-nostats','-hide_banner','-xerror','-i',str(movie),
          '-map','0:v','-vf',graph,'-vsync','0','-q:v','2',str(folder/'%02d.jpg'),
          '-map','0:a','-af','ebur128=peak=true','-f','null','-']
    proc=subprocess.run(args,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    info=proc.stderr.decode('utf-8','replace')
    if proc.returncode:raise RuntimeError(info[-1450:])
    assert f'{w}x{h}' in info and f'{fps} fps' in info and '48000 Hz, stereo' in info
    pts=re.findall(r' n:\s*(\d+) pts:\s*(\d+) pts_time:([\d.]+).*?mean:\[(\d+) ',info)
    assert len(pts)==total,(len(pts),total)
    assert all(int(i)==j and abs(float(t)-j/fps)<.0001 for j,(i,_,t,_) in enumerate(pts))
    assert len(set(np.diff([int(a[1]) for a in pts])))==1
    nearblack=[i/fps for i,a in enumerate(pts) if int(a[3])<22 and 1<i/fps<59]
    assert not nearblack
    assert not re.search(r'freeze_start',info)
    assert 'Duration: 00:01:00.00' in info
    summary=info.split('Summary:')[-1]
    lu=float(re.search(r'I:\s*(-?[\d.]+) LUFS',summary).group(1))
    peak=float(re.search(r'Peak:\s*(-?[\d.]+) dBFS',summary).group(1))
    assert peak<-.1 and -15<lu<-12
    paths=sorted(folder.glob('*.jpg'));assert len(paths)==32
    canvas=Image.new('RGB',(4*420,8*180),(7,12,18))
    for j,file in enumerate(paths):
        canvas.paste(Image.open(file).resize((417,177),Image.Resampling.LANCZOS),(j%4*420,j//4*180))
    canvas.save(folder/'contact.png',compress_level=1)
    return dict(path=str(movie),SHA256=hashlib.sha256(movie.read_bytes()).hexdigest(),size=movie.stat().st_size,
                seconds=60,fps=fps,dimensions=[w,h],frames=total,lufs=lu,true_peak_dBTP=peak,internal_black_frames=len(nearblack),frozen=False)
if __name__=='__main__':
    master=test(Path(str(dest)+'.mp4'),60,1920,816)
    share=test(out/'Coast-Rush-Share.mp4',30,1280,544)
    original=hashlib.sha256(Path('index.html').read_bytes()).hexdigest().upper()
    print(json.dumps([master,share,original],indent=2))
    (out/'verification.json').write_text(json.dumps(dict(master=master,share=share,game=original),indent=2))

