"""此行有迹 / A Trace of Us — original score & diegetic cues. 96 bpm, 24 bars, D minor.
No audio files, soundfonts, external samples or network. Rebuild: python media-tools/moonfall/audio/sound.py <dir>
"""
from pathlib import Path
import sys, json
import numpy as np
from scipy.signal import butter,sosfilt,oaconvolve
from scipy.ndimage import uniform_filter1d
from scipy.io.wavfile import write
R=48000
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
rng=np.random.default_rng(20261215)
T=np.arange(R*60)/R
pi=np.pi
tau=2*pi
B=.625
score=np.zeros((len(T),2),np.float32)
send=np.zeros_like(score)
fx=np.zeros_like(score)
fx_send=np.zeros_like(score)
def cut(t):return np.clip(t,0.,1.)
def env(t,att,release):
    return np.sin(cut(t/att)*pi*.5)**2*np.sin(cut((t[-1]-t)/release)*pi*.5)**2
def tt(d):return T[:round(R*d)]
def hp(x,f):return sosfilt(butter(2,f,btype='highpass',fs=R,output='sos'),x,axis=0)
def lp(x,f):return sosfilt(butter(2,f,fs=R,output='sos'),x,axis=0)
def noise(t,lo,hi):
    x=rng.standard_normal(len(t))
    if lo:x=hp(x,lo)
    x=lp(x,hi)
    return x/(x.std()+1e-10)
def add(at,x,amp,pan=0.,space=0.,sfx=False):
    j=int(round(at*R));n=min(len(x),len(T)-j)
    if n<=0 or j<0:return
    snd=x[:n].astype(np.float32)*amp
    bus,tail=(fx,fx_send) if sfx else (score,send)
    for i,vol in enumerate([np.sqrt(1-pan),np.sqrt(1+pan)]):
        bus[j:j+n,i]+=snd*vol
        if space:tail[j:j+n,i]+=snd*(space*vol)
def hz(n):return 440*2**((n-69)/12)
def key(at,n,v=.1,pan=.08,long=1.,glass=0):
    t=tt(4.8*long);f=hz(n);a=tau*f*t
    x=np.zeros_like(t)
    # An inharmonic felt piano with a quiet double string.
    for i,c in enumerate([1,.47,.23,.082,.076,.027,.019,.008]):
        h=i+1
        x+=c*np.sin(a*h*np.sqrt(1+.00015*h*h)+.16*i)*np.exp(-(1.15+.65*i)*t/long)
    x+=.43*np.sin(a*1.0021)*np.exp(-1.54*t/long)
    if glass:x+=.165*np.cos(a*3.002)*np.exp(-.86*t/long)+.081*np.cos(a*6.81)*np.exp(-1.65*t)
    x+=.085*noise(t,500,3800)*np.exp(-t*102)
    add(at,x*env(t,.006,.21),v,pan,.48)
def bow(at,n,d,v,pan=0,att=.47,horn=False):
    t=tt(d);f=hz(n)
    for i in [-1,0,1]:
        cents=i*6.6+rng.uniform(-2,2)
        phase=rng.uniform(0,tau)
        vibrato=1.+.0026*np.sin(tau*rng.uniform(4.2,5.5)*t+phase)*cut(t/.50)+.0019*np.sin(t*5+phase)
        vibrato-=.014*np.exp(-t/.045)
        a=tau*f*2**(cents/1200)*np.cumsum(vibrato)/R+phase
        x=np.zeros_like(t)
        harmonics=[1.,.78,.55,.43,.31,.16,.077,.038,.015] if horn else [1,.45,.246,.16,.13,.088,.076,.043,.037,.022,.016,.012]
        for k,w in enumerate(harmonics):
            if (k+1)*f>8000:break
            x+=w*np.sin(a*(k+1)+.26*k+phase*.84)*(.82+.18*np.sin(3*t+k+phase))
        x*=env(t,att,min(.79,d*.39))*(.9+.10*np.cos(6.5*t+phase))
        add(at,x,v*.52,pan+i*.21,.26 if horn else .41)
def pluck(at,n,v,pan,bite=False):
    t=tt(.74);q=tau*hz(n)*t
    x=np.sin(q+.022*np.sin(t*31))
    for j in range(2,9 if bite else 5):
        x+=(1.37 if bite else .72)/j*np.sin(q*j+.29*j)*np.exp(-t*2.4*j)
    add(at,(x+.042*noise(t,1300,5200))*np.exp(-t*7.6)*env(t,.021,.2),v,pan,.23)
def bass(at,n,d,v):
    t=tt(d);a=tau*t*hz(n)
    x=np.sin(a)+.53*np.sin(2*a)+.31*np.sin(3*a)+.17*np.sin(4*a)+.11*np.sin(5*a)
    add(at,np.tanh(x*1.21)*env(t,.051,.43),v,0,.07)
def drum(at,v,pan=0,big=False,hi=False):
    t=tt(2.4 if big else 1.08)
    freq=98 if hi else 46 if big else 61
    ph=tau*(freq*t+3.14*(1-np.exp(-t*45))+.75*(1-np.exp(-t*11)))
    x=(np.sin(ph)+.43*np.sin(ph*1.58)+.16*np.sin(ph*2.09))*np.exp(-t*(2.8 if big else 6.9))
    x+=noise(t,54,480)*.38*np.exp(-t*9)+noise(t,800,3600)*.22*np.exp(-t*61)
    if hi:x+=noise(t,1600,6900)*.27*np.exp(-t*16)
    add(at,np.tanh(x*1.4)*env(t,.003,.12),v,pan,.39 if big else .24)
def wash(at,v,d=2.9,pan=.45,reverse=False):
    t=tt(d)
    for s in [1,-1]:
        x=noise(t,3500,11000)*np.exp(-t*4/d)*env(t,.017,.33)
        add(at,x[::-1] if reverse else x,v*.65,pan*s,.35)
# Each chord has an independent low pedal and four upper voices. The last few bars
# open out from minor to a suspended ninth. No looped samples.
bars=[
 (26,50,57,64,65),(26,50,57,62,64),(22,53,57,60,65),(24,48,55,62,64),
 (26,50,53,57,64),(22,46,53,60,65),(29,48,53,57,64),(24,48,55,60,64),
 (26,50,53,57,64),(22,46,53,57,60),(21,45,52,58,61),(26,50,57,62,64),
 (26,50,57,62,65),(22,46,53,60,65),(29,48,53,57,64),(24,48,55,60,64),
 (31,50,55,58,62),(22,46,53,60,65),(29,48,53,57,64),(24,48,55,62,64),
 (26,50,53,57,64),(22,46,53,60,65),(26,50,57,62,64),(26,50,57,62,65)]
amount=[.28,.27,.48,.6,.88,.92,.94,1,.83,.72,.55,.07,.47,.64,.75,.94,1.,1.1,1.05,1.14,1.3,1.19,.66,.22]
for i,ch in enumerate(bars):
    at=i*2.5;m=amount[i];n,*upper=ch
    if i not in [11,23]:bass(at,n,2.88 if i!=22 else 4.4,.16*m)
    for j,(note,pan) in enumerate(zip(upper,[-.44,.16,.44,-.24])):
        bow(at+.03*j,note,3.37 if i not in [10,22] else (2.42 if i==10 else 4.5),.055*m,pan,.63 if i<4 else .38)
    if i in [4,5,6,7,8,9,12,13,14,15,16,17,18,19,20,21]:
        bow(at,n+12,2.69,.068*m,-.15,.18,True)
    if i in [3,4,5,6,7,8,9,10,12,13,14,15,16,17,18,19,20,21]:
        for j in range(8):
            note=upper[[0,1,2,1,0,2,3,2][j]]
            if i==10 and j>=6:break
            if i==12 and j<2:continue
            v=(.085 if j in (0,3,6) else .048)*m
            pluck(at+j*B*.5,note+(-12 if j%4==0 else 0),v,(-1)**j*.37,True)
            if i>=13 or i in [6,7,9]:
                pluck(at+j*B*.5+B*.25,note+12,.035*m,(-1)**(j+1)*.54)
    if i in [4,5,6,7,8,9,13,14,15,16,17,18,19,20,21]:
        drum(at,.245*m,big=True)
        for j in ([1.5,2.0,3.5] if i%2 else [1.5,2.5,3.]):
            drum(at+B*j,.115*m if j!=2 else .18*m,-.13 if j<2 else .27,hi=(j in [2,3.5]))
        if i in [7,15,19,21]:
            for j in range(3):drum(at+B*(3.25+.25*j),m*(.073+.026*j),-.32+.32*j,hi=True)
    if i in [4,8,13,17,20,22]:wash(at,.047*m)
    if i in [3,7,12,16,19,21]:wash(at+.58,.039,1.92,reverse=True)
# Five-note answer, first in glass, then in horns and a high violin.
motif=[(0,74,1.35),(.94,69,.75),(1.57,77,1.41),(2.82,76,1.08),(3.76,74,1.28)]
for start,half,v in [(.68,0,.092),(5.02,-5,.10),(10,0,.094),(15,-5,.074),(30.56,0,.078),(42.5,-5,.09),(50,0,.105)]:
    for j,(delta,n,d) in enumerate(motif):
        if start==15 and j==4:n=76
        note=n+half
        key(start+delta,note,v*(1-.16*(j%2)),-.31+.13*j,.95,1)
        if j in [0,2,4]:key(start+delta+.038,note-12,v*.47,.28,.81)
        if start in (10,15,42.5,50):
            bow(start+delta,note-12,d+.45,.095 if start>=42 else .071,-.11,.165,True)
            bow(start+delta+.08,note,d+.56,.066 if start>=42 else .043,.19,.20)
for pos,n,d in [(20,69,1.58),(21.56,65,1.14),(22.5,62,1.6),(24.06,65,.94),(25,64,1.65),(26.67,61,.72),
                (35,65,2.19),(37.5,67,1.39),(38.75,72,1.32),(40,70,1.56),(41.25,69,1.35),(42.5,65,2.2),
                (45,69,1.49),(46.25,72,1.45),(47.5,74,1.35),(48.75,76,1.2),(50,77,2.7),(52.5,81,2.64)]:
    bow(pos,n,d+.44,.06,-.4,.24)
    if n<75:key(pos,n+12,.042,.48,.71)
for pos,n in [(2.85,57),(8.77,67),(27.64,81),(28.87,74),(29.28,69),(30.08,62),(35.62,77),(36.6,72),
              (37.51,79),(38.15,76),(39.44,74),(40,70),(40.93,77),(41.89,81),
              (55.04,50),(55.1,57),(55.19,65),(55.23,74),(56.23,69),(57.12,76),(58.14,74)]:
    key(pos,n,.075 if n>=61 else .10,rng.uniform(-.3,.3),1.32,1)
drum(.19,.17,big=True);drum(5,.19,big=True);drum(22.5,.21,big=True);drum(55,.31,big=True)
print('Score: 24 bars',flush=True)
# Designed audio from the cabin, rather than an atmosphere on the Moon.
def air(at,d,v,lo,hi,attack,pan=0,echo=.16):
    t=tt(d)
    for s in [1,-1]:
        add(at,noise(t,lo,hi)*env(t,attack,max(.035,d-attack)),v*.58,pan+s*.32,echo,True)
def hit(at,v=.18,ring=False):
    t=tt(2.75)
    x=np.sin(tau*(36.71*t+2.27*(1-np.exp(-48*t))))*np.exp(-t*1.95)
    x+=.63*noise(t,33,166)*np.exp(-t*5.2)+.24*noise(t,160,1480)*np.exp(-t*13)
    if ring:
        for f in (165,277,477,714,1108):x+=.19*np.sin(tau*f*t)*np.exp(-t*8)
    add(at,x*env(t,.001,.18),v,0,.26,True)
def chime(at,f,v=.064):
    t=tt(.32)
    add(at,(np.sin(tau*f*t)+.28*np.sin(2*tau*f*t))*np.exp(-10*t)*env(t,.003,.11),v,.11,.16,True)
def whoosh(at,d,v):
    air(at-d*.73,d,v,76,650,d*.63)
    air(at-d*.42,d*.77,v*.46,500,8900,d*.38)
    t=tt(d)
    add(at-d*.72,np.sin(tau*(t*132-45*t*t/d))*env(t,d*.64,d*.4),v*.67,.12,.23,True)
for pos,d,v in [(4.93,2,.095),(9.98,1.84,.129),(15,.98,.122),(17.5,1.26,.16),(18.76,.8,.11),
                (19.96,1.16,.14),(21.6,1.81,.13),(27.49,.62,.06),(30.6,1.15,.084),(34.99,.84,.12),
                (37.5,.57,.086),(39.99,.94,.08),(43.9,2.14,.10),(47.5,1.13,.14),(49.85,2.14,.18),(54.92,1.65,.11)]:
    whoosh(pos,d,v)
for pos,v in [(.14,.113),(10,.20),(17.5,.165),(20,.145),(27.5,.125),(28.425,.28),(28.54,.12),
              (30.25,.126),(31.65,.12),(35,.12),(40.5,.15),(41.23,.15),(42.5,.23),(47.5,.2),(50,.25),(55,.23)]:
    hit(pos,v,27.9<pos<33 or 40<pos<43)
for pos,f in [(.36,880),(.55,1320),(20,622),(20.16,932),(24.62,739),(25.38,739),(26.1,739),(26.7,739),
              (27.17,739),(27.54,739),(27.88,739),(28.14,739),(28.63,587),(28.83,880),
              (30.25,784),(30.36,1175),(40.5,660),(40.59,880),(41.23,880),(41.31,1320),(42.54,784)]:
    chime(pos,f,.033 if 24<pos<28.4 else .055)
for pos,d,v in [(.0,9.95,.055),(9.6,7.8,.084),(17.4,4.78,.12),(21.3,7.14,.122),(42.4,12.55,.11)]:
    air(pos,d,v,26,154,d*.24)
    air(pos,d,.28*v,370,1290,d*.43)
# Near-field thruster roar cuts off at the exact computed touchdown.
for pos,d,vol in [(24,4.43,.103),(42.5,1.78,.087),(47.51,2.93,.125)]:
    t=tt(d)
    x=noise(t,60,470)+.32*noise(t,450,2900)
    add(pos,x*(.36+.58*cut(t/d))*env(t,.24,.05),vol,0,.11,True)
# The electric motor and tread ticks follow ground speed read from the simulation.
states=json.loads((out/'trace.json').read_text())
t=tt(8.1);v=np.interp(t+31.53,[s['frame']/30 for s in states],[s['speed'] for s in states])/7.6
q=tau*np.cumsum(118+v*247)/R
x=(np.sin(q)+.38*np.sin(q*2)+.21*np.sin(q*3.04))*.029+.036*noise(t,55,350)
x+=noise(t,260,1750)*(.017+.016*np.sin(tau*np.cumsum(7+v*18)/R))
add(31.53,x*np.sqrt(abs(v))*env(t,.2,.2),1,.17,.14,True)
for p in np.arange(31.85,39.32,.147):
    i=round(R*(p-31.53));u=abs(v[i]);j=tt(.127)
    add(p+rng.uniform(-.028,.028),noise(j,130,1960)*env(j,.002,.09)*np.exp(-j*35),.062*u,rng.uniform(-.57,.57),.1,True)
print('Foley: landing sync',states[860]['hitFrame'],flush=True)
# Decorrelated early reflections and diffuse tails in two frequency bands.
def hall(buf,d):
    signal=np.zeros_like(buf);t=tt(d)
    for ch in range(2):
        ir=(lp(noise(t,155,7600),6800)*np.exp(-8*t/d)+1.23*noise(t,110,1700)*np.exp(-5*t/d))
        ir*=env(t,.071,.22);ir[t<.019]=0
        ir*=.84/np.linalg.norm(ir)
        for q,amp in [(.031,.25),(.043,.23),(.088,.17),(.158,.105)]:
            ir[round((q+.004*ch)*R)]+=amp
        signal[:,ch]=oaconvolve(buf[:,ch]+buf[:,1-ch]*.23,ir)[:len(buf)]
    return signal
music=score+hall(send,4.65)
music[int(.469*R):]+=.108*hp(music[:-int(.469*R),::-1],360)
fx+=hall(fx_send,1.86)
fix=lambda curve:np.interp(T,*zip(*curve))[:,None]
music*=fix([(0,.92),(5,1.04),(9,.95),(10,.91),(20,.88),(25,.99),(27.3,.91),(27.54,.15),(28.45,.21),(29.95,.83),
            (32.5,1),(40,1),(42.5,.98),(47,.88),(49.65,.64),(50,1),(54.8,.89),(55,1),(60,1)])
def master(x):
    # Gently ride bus level, then limit a few transient peaks.
    x=hp(x,25)
    rms=np.sqrt(np.maximum(0,uniform_filter1d((x*x).mean(axis=1),size=round(R*.37))))
    gain=uniform_filter1d(np.maximum(1,rms/.208)**(-.64),size=round(R*.18))
    y=x*gain[:,None]*fix([(0,0),(.10,1),(58.31,1),(59.77,.25),(59.99,0)])
    y=.928*np.tanh(1.22*y)
    power=[round(float(10*np.log10(np.mean(z*z)+1e-10)),1) for z in np.array_split(y,24)]
    print('RMS dB per bar',power,'peak',abs(y).max())
    return np.int16(np.clip(y*32767,-32768,32767))
write(out/'music.wav',R,master(music))
write(out/'mix.wav',R,master(music+fx*.81))
