"""Render the three original scores and matching rhythm maps from one arrangement.
Instrument WAVs are from VSCO 2 Community Edition, CC0; pitches here use MIDI C4=60.
"""
from pathlib import Path
from functools import lru_cache
import json
import os
import math
import random
import re
import subprocess
import warnings

import numpy as np
from scipy import signal
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
WORK = HERE.parents[1] / 'output/playwright/tides'
SAMPLES = Path(os.environ.get('VSCO_BANK', WORK / 'chamber'))
ENCODER = os.environ.get('FFMPEG', 'ffmpeg')
RATE = 44100
NOTE = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
STRINGS = {'vn', 'vc', 'bass', 'horn', 'cl', 'fl'}
PAN = dict(piano=-.15, harp=.38, vn=-.41, vc=.24, bass=.08, pizz=-.21,
           horn=-.32, spic=.17, vcshort=.35, glock=.46, cl=.17, fl=-.08,
           deep=0, brush=.28, snare=-.12, snare2=-.16, sh=.39, tamb=.52,
           wood=-.38, crash=.47, tri=-.5, roll=-.21, swell=.28)
files = {}
for file in SAMPLES.glob('*.wav'):
    inst, _, key = file.stem.partition('-')
    octave = 1 if inst in ('piano', 'harp') else 2
    pitch = NOTE[key[0]] + ('#' in key) + 12*(int(key[-1])+octave) if key else 0
    files.setdefault(inst, {})[pitch] = file


@lru_cache(None)
def sample(inst, midi):
    bank = files[inst]
    key = min(bank, key=lambda n: (abs(n-midi), n))
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        rate, data = wavfile.read(bank[key])
    raw = data.astype(np.float64)
    if raw.ndim > 1:
        raw = raw.mean(axis=1)
    raw = signal.sosfilt(signal.butter(2, 32, 'highpass', fs=rate, output='sos'), raw)
    raw /= np.abs(raw).max()
    if inst not in ('swell', 'roll', 'brush'):
        onset = np.argmax(np.abs(raw) > (.084 if inst in STRINGS else .047))
        raw = raw[max(0, onset-int(.01*rate)):]
    if inst in STRINGS:
        # Start just before the bow or breath reaches the note, not at the noise floor.
        energy = np.sqrt(np.maximum(0, signal.fftconvolve(raw**2, np.ones(900)/900, mode='same')))
        threshold = np.max(energy[:rate])*.40
        raw = raw[max(0, np.argmax(energy>threshold)-int(.028*rate)):]
    # Match tuning across performers using the first five harmonics.
    detune = 0
    if key and inst not in ('pizz', 'spic', 'vcshort'):
        window = raw[:int(1.26*rate)]
        spectrum = np.abs(np.fft.rfft(window*np.hanning(len(window)), n=rate*4))
        f = 440*2**((key-69)/12)
        cents = np.arange(-31, 32)
        hz = f*2**(cents/1200)
        quality = sum(spectrum[np.round(hz*4*i).astype(int)]/i for i in range(1, 6))
        detune = cents[np.argmax(quality)]*.01
    level = np.sqrt(np.mean(raw[:int(.45*rate)]**2))
    if inst in STRINGS:
        level = max(level, np.sqrt(np.mean(raw[:int(1.4*rate)]**2))*.65)
    speed = (rate/RATE)*2**((midi-key-detune)/12)
    y = np.interp(np.arange(0, len(raw)-1, speed), np.arange(len(raw)), raw)
    y *= .168 / max(.057, level)
    fade = int(RATE*(.017 if inst in STRINGS else .002))
    y[:fade] *= np.sin(np.linspace(0, np.pi/2, fade))**2
    return y.astype('f')


class Score:
    def __init__(self, name, title, bpm, bars, meter=4):
        self.name, self.title, self.bpm, self.bars, self.meter = name, title, bpm, bars, meter
        self.beat = 60/bpm
        self.rng = random.Random(bpm)
        self.pick = []
        self.music = np.zeros((round(RATE*(self.beat*meter*bars+4.3)), 2), 'f')
        self.bar = 0

    def play(self, inst, midi, at, length, gain, weight=0, pan=None):
        clock = self.bar*self.meter + at
        if weight > 0:
            self.pick.append([round(clock*12), int(midi), round(length*12), weight])
        warm = .013 if inst in STRINGS else .006
        onset = max(0, round((.13+clock*self.beat+self.rng.uniform(-.011,.011)-warm)*RATE))
        wave = sample(inst, int(midi))
        sustained = inst in STRINGS
        release = .151 if sustained else .31
        trim = min(len(self.music)-onset, len(wave), int(RATE*(length*self.beat+release)))
        if trim <= 0:
            return
        line = wave[:trim].copy()
        if sustained and trim > RATE*.61:
            line *= 1 + .18*np.sin(np.linspace(-.63, 3.8, trim))
        tail = min(int(release*RATE), trim//2)
        line[-tail:] *= np.cos(np.linspace(0, math.pi/2, tail))**2
        pos = PAN[inst] if pan is None else pan
        pos += self.rng.uniform(-.041,.041)
        amplitude = gain*self.rng.uniform(.93,1.06)
        self.music[onset:onset+trim,0] += line*(amplitude*math.sqrt(.5-.5*pos))
        self.music[onset:onset+trim,1] += line*(amplitude*math.sqrt(.5+.5*pos))

    def beat_hit(self, inst, at, gain, weight=0, span=2):
        self.play(inst, 0, at, span, gain, weight)

    def melody(self, inst, phrase, gain, shift=0, double=None, double_gain=.28):
        # Relative to the start of each bar. A dot is an explicit rest.
        # Durations are written in sixteenth notes.
        loc = 0
        for word in phrase.split():
            pitch, length = word.split('/')
            beats = int(length)*.25
            if pitch != '.':
                midi = int(pitch)+shift
                accent = gain*(1.10 if loc == 0 else 1 if loc*2 % 2 == 0 else .89)
                self.play(inst, midi, loc, beats, accent, 3)
                if double:
                    partner, interval = double
                    self.play(partner, midi+interval, loc, beats, accent*double_gain)
            loc += beats
        if abs(loc-self.meter)>.001:
            raise ValueError((self.name,self.bar,phrase,loc))

    def chord(self, inst, pitches, t, length, gain, arpeggio=0):
        for i,m in enumerate(pitches):
            self.play(inst, m, t+i*arpeggio, length, gain/(1+i*.095))

    def end(self, bitrate='160k'):
        rng = np.random.default_rng(self.bpm)
        length = int(2.3*RATE)
        dry = self.music
        central = dry.mean(axis=1)
        for ear in range(2):
            ir = rng.standard_normal(length)*np.exp(-np.arange(length)/(RATE*.38))
            ir[:round(.024*RATE)] = 0
            ir = signal.sosfilt(signal.butter(2,5100,fs=RATE,output='sos'), ir)
            ir /= np.linalg.norm(ir)
            ir[int(RATE*(.057+.015*ear))] += .35
            ir[int(RATE*(.123-.022*ear))] -= .27
            dry[:,ear] += .31*signal.oaconvolve(central, ir, mode='full')[:len(dry)]
        # A gentle stereo-linked compressor preserves the large instrumental changes.
        energy = (dry[:,0]**2+dry[:,1]**2)*.5
        smooth = signal.fftconvolve(energy, np.ones(14000,'f')/14000, mode='same')
        rms = np.sqrt(np.maximum(smooth, .000001))
        median = np.median(rms[rms>.015])
        envelope = (.062*median+rms)**.38 * median**.62
        dry *= (.159/envelope)[:,None]
        dry[:] = np.tanh(dry*1.07)*.959
        dry[-RATE:] *= np.linspace(1,0,RATE)[:,None]
        music_path=HERE/'assets'/(self.name+'.mp3')
        subprocess.run([str(ENCODER),'-loglevel','error','-y','-f','f32le','-ar',str(RATE),
                        '-ac','2','-i','pipe:0','-codec:a','libmp3lame','-b:a',bitrate,
                        '-metadata','title='+self.title, '-metadata','artist=归潮航记',
                        str(music_path)],input=dry.astype('<f').tobytes(),check=True)
        print(self.title, round(len(dry)/RATE,2),'seconds',len(self.pick),'events',
              round(10*np.log10(np.mean(dry**2)),2),'dB RMS',round(np.max(np.abs(dry)),3),'peak',flush=True)
        return dict(title=self.title, tempo=self.bpm, meter=self.meter, duration=round(len(dry)/RATE,4),
                    events=sorted(self.pick), bars=self.bars)


def ebb():
    # 6/8, E minor. Lantern motif on harp and piano, flute answer above low strings.
    theme = [
        './4 71/2 76/4 79/2', '78/6 74/2 71/2 69/2', '67/4 69/2 71/4 74/2', '71/8 ./2 66/2',
        '67/2 71/2 76/2 79/5 78/1', '76/3 74/1 71/2 69/4 67/2', '66/4 69/2 71/4 74/2', '71/8 ./4',
        '76/4 79/2 83/4 81/2', '79/3 78/1 76/2 74/4 71/2', '69/4 71/2 74/3 76/1 74/2', '71/6 67/4 66/2',
        '64/3 67/1 71/2 76/4 79/2', '78/4 76/2 74/3 71/1 69/2', '71/6 78/2 76/2 75/2', '76/10 ./2',
        '79/4 78/2 76/3 74/1 76/2', '81/4 79/2 78/4 74/2', '76/3 79/1 83/2 86/4 83/2', '79/6 78/6',
        '76/4 74/2 71/2 67/2 69/2', '71/4 74/2 76/4 78/2', '79/4 81/2 83/3 81/1 79/2', '78/8 71/2 74/2',
        '76/3 78/1 79/2 83/4 81/2', '79/3 78/1 76/2 74/4 71/2', '69/4 71/2 74/2 76/2 74/2', '71/6 67/4 66/2',
        '64/2 67/2 71/2 76/3 78/1 79/2', '81/3 79/1 78/2 76/2 74/2 71/2', '69/4 71/2 75/3 78/1 75/2', '76/10 ./2',
        './2 71/2 76/2 79/4 76/2', '74/6 71/4 67/2','66/4 71/2 75/3 78/1 75/2','76/12'
    ]
    chords = {
        'e':(40,47,55,59,64,66),'c':(36,43,52,55,59,64),'a':(45,52,55,60,64,71),
        'd':(38,45,54,57,62,64),'g':(43,50,55,59,62,66),'b':(35,42,51,57,63,66),
        's':(35,42,52,54,59,66),'m':(40,47,52,55,59,64)
    }
    changes='edcg cadb cdag cdbm cdgs accb cdag cabm cdbe'.replace(' ','')
    score=Score('ebb','折月入川',96,len(theme),3)
    for i,phrase in enumerate(theme):
        score.bar=i
        chord=chords[changes[i]]
        peak=16<=i<32
        dynamics=(.62 if i<4 else .87 if i<16 else 1.05 if i<32 else .70)
        voice='piano' if i<8 or i>=32 else 'fl' if i<16 else 'vn' if i<24 else 'fl'
        score.melody(voice,phrase,.88*dynamics,double=('harp',0) if peak else None,double_gain=.43)
        if i==35:
            score.chord('harp',chord,0,4,.47,.081)
            score.chord('piano',[40,52,59,67,71],0,4,.45,.025)
            score.play('glock',88,.56,3,.14)
            continue
        pattern=[0,1,2,4,3,2] if i%4<2 else [0,1,3,2,4,5]
        for j,k in enumerate(pattern):
            if not i%8==7 or j<4:
                score.play('harp',chord[k],j*.5,1.76,dynamics*(.42 if j in (0,3) else .315),2 if j in (0,3) else 1)
        if i>=4:
            score.play('vc',chord[0]+12,0,2.85,dynamics*.39)
            score.play('vn',chord[3]+12,0,2.77,dynamics*.132,pan=.5)
        if i>=8 and i<32:
            score.play('bass',chord[0],0,2.77,.38*dynamics)
            score.play('piano',chord[1],1.5,1.37,.37*dynamics)
            if i%2==1:
                score.play('glock',chord[4]+24,1.5,2,.132*dynamics,1)
            score.beat_hit('brush',0,.094*dynamics,span=2.81)
            score.beat_hit('wood',1.5,.093*dynamics,2)
        if peak:
            score.play('cl',chord[2]+12,0,1.43,.23)
            score.play('cl',chord[4],1.5,1.42,.21)
            score.beat_hit('deep',0,.226,2)
            score.beat_hit('sh',1.5,.09)
            score.play('piano',chord[2],.75,1.42,.21,1)
            score.play('piano',chord[3],2.25,1,.17,1)
        if i in (7,15,23,31):
            score.beat_hit('swell',1.04,.153,span=4.7)
        if i in (8,16,24):
            score.beat_hit('tri',0,.124)
    return score.end()


def sails():
    # D major, a jaunty voyage with a clarinet counterphrase and a wider last chorus.
    a = [
        '69/3 71/1 74/4 78/3 76/1 74/2 71/2', '69/4 66/2 69/2 73/6 69/2',
        '71/3 73/1 74/2 78/2 81/3 78/1 76/2 74/2', '71/6 69/2 67/4 66/2 64/2',
        '66/2 69/2 74/3 76/1 78/4 81/4','83/3 81/1 79/2 78/2 76/4 74/2 71/2',
        '69/2 74/2 76/2 78/2 76/3 74/1 73/2 71/2','74/8 ./4 66/2 69/2'
    ]
    b = [
        '71/6 74/2 78/3 76/1 74/2 71/2','73/6 69/2 66/4 ./2 66/2',
        '67/3 71/1 74/2 76/2 79/4 78/2 74/2','76/8 ./2 69/2 71/2 73/2',
        '74/4 73/2 71/2 69/4 66/2 64/2','62/4 66/2 67/2 71/4 74/4',
        '76/3 78/1 79/2 83/2 81/2 79/2 78/2 76/2','73/6 69/4 71/2 73/2 76/2'
    ]
    chorus = [
        '78/6 74/2 81/4 78/2 76/2','74/3 76/1 78/2 81/2 83/6 81/2',
        '79/4 78/2 76/2 74/3 76/1 78/2 74/2','76/6 73/2 69/4 ./2 69/2',
        '71/3 74/1 78/4 83/4 81/2 78/2','79/2 78/2 76/2 74/2 71/4 74/4',
        '73/2 74/2 76/2 78/2 81/3 79/1 78/2 76/2','74/8 ./2 69/2 71/2 73/2'
    ]
    coda = [
        '79/6 78/2 76/3 74/1 71/4','69/2 71/2 74/2 78/2 81/6 78/2',
        '76/3 74/1 73/2 71/2 69/3 71/1 73/2 76/2','74/16'
    ]
    theme=a+b+chorus+a[:4]+chorus[4:]+coda
    changes='dabg dged bfgA dgeA dbgA bgAd dabg bgAd gdAd'.replace(' ','')
    chords={
        'd':(38,45,54,57,62,66),'a':(37,45,52,57,61,64),'A':(33,40,52,57,61,64),
        'b':(35,42,54,59,62,66),'g':(43,50,55,59,62,67),'f':(42,49,54,57,61,66),
        'e':(40,47,52,55,59,64)
    }
    score=Score('sails','风从橘海来',119,len(theme))
    for i,phrase in enumerate(theme):
        score.bar=i
        chord=chords[changes[i]]
        loft=16<=i<24 or 28<=i<35
        swell=.76 if i<4 else .84 if 8<=i<12 else 1.11 if loft else .96
        voice='piano' if i<4 or 24<=i<28 else 'cl' if i<8 else 'fl' if i<16 else 'vn'
        score.melody(voice,phrase,.75*swell,double=('piano',0) if loft else ('pizz',0),double_gain=.54 if loft else .29)
        if i==35:
            score.chord('harp',chord,0,5,.56,.07)
            score.chord('piano',chord,0,5,.35,.02)
            score.play('glock',86,.41,4,.14)
            score.chord('horn',[50,57,62],0,2.51,.19)
            score.beat_hit('deep',0,.38,1)
            score.beat_hit('crash',0,.097)
            continue
        for j,k in enumerate([0,1,3,4,1,2,3,2] if i%2 else [0,1,2,3,4,3,2,1]):
            g=[.49,.26,.29,.25,.34,.24,.31,.21][j]
            score.play('harp' if i<16 or i>=24 else 'piano',chord[k],j*.5,1.41,g*swell,2 if j in (0,4) else 1)
        for j,idx in enumerate([0,1,0,1]):
            at=j if j!=3 else 3.5
            if i<4 and j%2:continue
            score.play('vcshort',chord[idx],at,.55,.47*swell,2 if j==3 else 1)
        if i>2:
            for j in ([.5,1.5,2.5,3.5] if loft or i%2 else [1,3]):
                score.chord('spic' if loft else 'pizz',chord[2:5],j,.44,.18*swell,.013)
            score.play('bass',chord[0],0,1.86,.44*swell)
            score.play('bass',chord[1],2,1.75,.34*swell)
        if 4<=i<16 or loft:
            score.play('vc',chord[3],0,3.67,.29*swell)
            score.play('vn',chord[4],0,3.8,.215*swell,pan=.5)
            if loft:
                score.play('horn',chord[2],0,1.75,.31)
                score.play('horn',chord[3],2,1.33,.261)
                if i%2==1:score.play('glock',chord[5]+12,2.5,1.67,.13)
        if i>=4:
            score.beat_hit('deep',0,.365*swell,2)
            score.beat_hit('deep',2 if i%2 else 2.5,.235*swell,1)
            for j in [1,3]:
                score.beat_hit('wood' if not loft else 'snare2',j,.143*swell,2,span=.94)
            for j in range(4):
                score.beat_hit('sh',j+.5,.092*swell,1,span=.31)
        if i in (3,15,23,27,34):
            for j in range(5):
                score.beat_hit('snare',2.75+j*.25,.075+j*.033,1,span=.37)
        if i in (4,16,28):
            score.beat_hit('crash',0,.166)
            score.beat_hit('tri',0,.117)
        if i in (7,15,23,27,34):score.beat_hit('swell',1.48,.19,span=5)
    return score.end()


def beacon():
    # C minor, a rising three-note call. Narrowing syncopations and an articulated string ostinato.
    intro=[
        '60/3 67/1 72/4 ./2 67/2 70/2 72/2','75/6 74/2 72/4 67/4',
        '68/3 70/1 72/2 75/2 77/3 75/1 74/2 72/2','71/6 67/2 ./4 67/2 71/2'
    ]
    verse=[
        '72/3 67/1 72/2 75/2 79/4 77/2 75/2','74/3 70/1 74/4 77/3 79/1 77/2 74/2',
        '75/6 72/2 68/3 70/1 72/2 75/2','77/4 74/2 70/2 67/4 65/2 67/2',
        '68/2 72/2 75/3 77/1 79/2 80/2 79/2 75/2','77/6 75/2 74/4 70/2 74/2',
        '75/2 77/1 79/1 80/2 79/2 77/3 75/1 74/2 72/2','71/6 74/2 79/4 67/2 71/2'
    ]
    chorus=[
        '79/4 75/2 72/2 84/6 82/2','80/3 79/1 77/2 75/2 74/3 75/1 77/2 79/2',
        '80/4 75/2 72/2 79/3 77/1 75/2 72/2','74/8 70/3 72/1 74/2 77/2',
        '79/3 80/1 82/4 84/3 82/1 80/2 79/2','77/4 80/2 79/2 77/3 75/1 74/2 72/2',
        '74/2 75/2 77/3 79/1 80/2 79/2 77/2 74/2','72/8 ./2 67/2 70/2 72/2'
    ]
    bridge=[
        '75/6 74/2 72/4 70/4','68/4 72/4 77/4 75/2 74/2',
        '75/6 79/2 82/6 79/2','77/8 74/4 ./4',
        '72/3 74/1 75/4 80/6 79/2','77/3 75/1 74/2 72/2 70/4 74/4',
        '75/3 77/1 79/2 80/2 82/2 80/2 79/2 77/2','74/4 71/2 67/2 71/2 74/2 77/2 79/2'
    ]
    finale=[
        '84/4 79/2 75/2 72/3 74/1 75/2 79/2','80/3 79/1 77/2 75/2 74/2 72/2 70/2 68/2',
        '67/3 71/1 74/2 77/2 79/2 77/2 74/2 71/2','72/16'
    ]
    theme=intro+verse+chorus+bridge+verse+chorus+finale
    changes='ccag ctae atfg ctat efGc afeta teg ctaeatfg ctat efGc cagc'.replace(' ','')
    chord_map={
        'c':(36,43,51,55,60,63),'t':(34,41,50,53,58,62),'a':(32,39,51,56,60,63),
        'e':(39,46,51,55,58,63),'f':(41,48,53,56,60,65),'g':(31,38,50,55,59,62),
        'G':(38,43,50,53,59,62)
    }
    score=Score('beacon','万灯逐鲸',148,len(theme))
    for i,phrase in enumerate(theme):
        score.bar=i
        chord=chord_map[changes[i]]
        loud=12<=i<20 or i>=36
        quiet=20<=i<24
        voice='piano' if i<4 or quiet else 'vn' if loud or i<12 else 'fl'
        gain=.77 if quiet else .93 if loud else .83
        score.melody(voice,phrase,gain,double=('piano',0) if not quiet else ('harp',0),double_gain=.54)
        if i==47:
            score.chord('piano',chord,0,5,.48,.042)
            score.chord('horn',chord[2:5],0,2.83,.32)
            score.play('vc',48,0,3.8,.52)
            score.play('glock',84,0,5,.22)
            score.beat_hit('deep',0,.87,2)
            score.beat_hit('crash',0,.24,1)
            continue
        if i in (3,11,19,27,35,43,46):
            score.beat_hit('swell',.87,.26,span=5.36)
            score.beat_hit('roll',2,.17,span=2.4)
        if i in (4,12,28,36,44):
            score.beat_hit('crash',0,.21,2)
        if quiet:
            for j,k in enumerate([0,1,2,4,5,4,3,4]):
                score.play('harp',chord[k],j*.5,1.9,.39,1)
            score.play('vc',chord[0]+12,0,3.78,.41)
            continue
        for j in range(8):
            leader=j in (0,3,6)
            k=[0,1,1,0,1,2,1,1][j]
            score.play('vcshort',chord[k],j*.5,.49,.51 if leader else .26,2 if leader else 1)
            score.play('spic',chord[[2,3,4,3,2,4,3,4][j]],j*.5,.47,.347 if leader else .23)
            if i>=28 or loud:
                score.beat_hit('sh',j*.5,.094 if j%2 else .067,span=.33)
        score.play('bass',chord[0],0,2.84,.59)
        score.play('bass',chord[1],3,.81,.38)
        if i>=4:
            score.play('horn',chord[2],0,3.22,.41 if loud else .24)
            score.play('vn',chord[4],0,3.63,.27,pan=.57)
            score.beat_hit('deep',0,.68,2)
            score.beat_hit('deep',1.5,.39,2)
            score.beat_hit('deep',3,.46,2)
            score.beat_hit('snare',2,.271,2)
        if loud:
            score.play('horn',chord[3],0,1.33,.31)
            score.play('horn',chord[4],1.5,1.35,.32)
            score.play('cl',chord[4]+12,2,1.6,.251)
            score.play('glock',chord[4]+24,0,1.71,.138)
            score.beat_hit('tamb',1,.14,1)
            score.beat_hit('tamb',3,.14,1)
        if i>24 or i%4==3:
            for j in ([1.75,2.75,3.25,3.75] if i%4==3 else [.75,2.75]):
                score.beat_hit('snare2',j,.156 if j>3 else .112,1,span=.47)
    return score.end()


if __name__ == '__main__':
    book = [ebb(), sails(), beacon()]
    with (HERE / 'score.js').open('w', encoding='utf8') as scorefile:
        scorefile.write('// Generated by score.py. Each event gives start, MIDI pitch, duration (in twelfths of a beat), and accent.\n')
        scorefile.write('const setlist=[\n')
        for song in book:
            events = song.pop('events')
            scorefile.write('  '+json.dumps(song, ensure_ascii=False)[:-1]+', "events":[\n')
            for index in range(0,len(events),8):
                scorefile.write('    '+','.join(json.dumps(e) for e in events[index:index+8])+',\n')
            scorefile.write('  ]},\n')
        scorefile.write('];\n')
