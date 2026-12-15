"""Stereo dub for the 60-second Coast Rush film. Run after score.py and motor.py."""
from pathlib import Path
from scipy.io import wavfile
from scipy import signal, ndimage
import numpy as np
from motor import RATE as sr, write_pcm24, stereo, sound_noise, smoothstep as ease
out = Path('output/trailer')
def read(name):
    rate,x=wavfile.read(out/(name+'.wav'))
    assert rate==sr and x.shape==(sr*60,2)
    return x.astype(float)/(np.iinfo(x.dtype).max+1)
def amp(db):
    return 10**(db/20.)
def dub():
    t=np.arange(sr*60)/sr
    rng=np.random.default_rng(713)
    effects=np.zeros((len(t),2))
    def push(at, length, gain, side, deep=1):
        # Short moving air, heavier near the camera. A small offset between
        # the two ears keeps the centre open for the engine and the lead.
        a,b=round(sr*(at-length)),round(sr*(at+length*1.5))
        u=(t[a:b]-at)/length
        n=len(u)
        mass=sound_noise(rng,n,48,240)
        swish=sound_noise(rng,n,280,2560)
        rain=sound_noise(rng,n,2340,8800)
        body=(mass*deep*.93+swish*.5+rain*.22*np.exp(-abs(u)*5))
        body*=np.exp(-np.abs(u)*4.4)*ease((u+1)*3)*ease((1.5-u)*3)
        az=side*np.tanh(4*u)
        effects[a:b]+=stereo(gain*body,az)
    for item in [(3.49,.48,.093,.76),(5,.24,.059,-.69),(6,.41,.067,.55),(8.49,.41,.083,-.75),
                 (10,.33,.065,.47),(11,.32,.07,-.45),(11.99,.72,.12,.82),(15.72,.46,.074,-.88),
                 (16.65,.37,.078,.93),(17.47,.42,.083,-.83),(19,.5,.064,.64),(20,.38,.061,-.77),
                 (22,.4,.074,.91),(25.53,.51,.106,.96),(26,.79,.091,-.66),(32,.62,.044,.73),
                 (35.98,.72,.08,.86),(38,.55,.087,-.87),(39,.45,.08,.67),(40,.41,.125,-.78),
                 (43.5,.38,.072,-.62),(45.49,.55,.136,-.95),(46,.3,.065,.59),(47.5,.32,.075,-.7),
                 (49,.33,.074,.61),(50,.32,.068,-.79),(51,.39,.072,.8),(52,.34,.081,-.77),
                 (53.95,.59,.14,.91),(54.34,.48,.075,-.7),(55.25,.56,.052,.96,.4)]:
        push(*item)
    # A tiny metallic relay and a rising electric filament at the light cut.
    for at,gain in [(3.487,.12),(4.982,.086),(10.985,.088),(54.25,.06)]:
        a=round(at*sr); b=a+sr//2
        u=t[a:b]-at
        snap=sound_noise(rng,len(u),320,7600)*np.exp(-u*96)
        ring=np.cos(6.2831853*(1280*u-265*u**2))*np.exp(-u*22)*.49
        effects[a:b]+=stereo((snap+ring)*gain*ease(u/.0015),.2)
    # Clock the three start lights and resolve up an octave on launch.
    for pos, pitch in [(9,587.33),(10,587.33),(11,587.33),(12,1174.66)]:
        a=pos*sr
        u=t[a:a+sr]-pos
        tau=2*np.pi
        phase=tau*(u*pitch+.115*(1-np.exp(-u*125)))
        tone=np.sin(phase)+.24*np.sin(2*phase)+.11*np.sin(3.01*phase)
        tone*=ease(u/.0035)*np.exp(-u*(7 if pos==12 else 13))*.112
        for delay,pan,energy in [(0.,0.,1.),(.084,-.6,.22),(.139,.65,.15)]:
            start=a+round(delay*sr)
            effects[start:start+len(tone)]+=stereo(energy*tone,pan)
    # Lightly scoop the constant engine whine in the presence range.
    engine=read('motor')
    mid=signal.sosfilt(signal.butter(2,[390,2450],'bandpass',fs=sr,output='sos'),engine,axis=0)
    engine-=.39*mid
    def ride(points):
        time,db=zip(*points)
        return amp(np.interp(t,time,db))[:,None]
    engine*=ride([(0,2),(3.4,2),(3.57,-4),(5.4,-3),(6,-5.7),(8.4,-4),(10,-4),(11.7,-2),
                  (12.14,-2.7),(12.68,-5),(14.4,-6.2),(16,-6.6),(17.6,-4),(20,-5.1),(22.7,-4.6),
                  (24.95,-5),(25.5,-1),(26,-6.8),(29.4,-7.4),(31.8,-8),(32.2,0),(35.8,1),
                  (36.35,-3),(39.7,-4.8),(40.8,-6.1),(43.4,-5),(45.5,-2),(46.1,-6),(49,-6.4),
                  (52,-6.5),(53.78,-3.6),(54.1,-4),(55,-4.5),(56,-10),(60,-12)])
    music=read('score')*ride([(0,.4),(6,.8),(11.38,.6),(11.92,-3),(12.17,-1),(13,.3),
              (15.2,-.65),(16.5,.75),(24.9,.6),(25.54,-1.6),(26,.7),(32,1.4),(36,.7),
              (39.94,-.9),(40,.15),(45.49,-.72),(46,.5),(53.6,-.4),(53.913,-3.4),(54,.8),(60,1.35)])
    mix=(music+engine+effects)*amp(.5)
    mix*=ease(t/.054)[:,None]*ease((60-t)/.52)[:,None]
    peak=ndimage.maximum_filter1d(abs(mix).max(axis=1),size=1601)
    limiter=ndimage.uniform_filter1d(np.minimum(.813/(peak+1e-8),1.),size=1297)
    mix*=limiter[:,None]
    assert np.isfinite(mix).all() and abs(mix).max()<.82
    print('Peak dBFS',20*np.log10(abs(mix).max()),'Limiting at',round((limiter<.999).mean()*100,3),'%')
    write_pcm24(out/'master.wav',mix)
if __name__=='__main__':
    dub()

