"""Spot effects for 一条都不少. Time in seconds, gain before print trim.
All Foley is procedural. The two chimes also carry the mother/calf motif.
"""
import math

import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile

from bank import RATE, WORK

TAU = 2 * math.pi


def seconds(length):
    return np.arange(round(length * RATE)) / RATE


def fade(t, duration):
    u = np.clip(t / max(.0001, duration), 0, 1)
    return u*u*(3-2*u)


def resonant(x, low, high, order=2):
    sos = signal.butter(order, [low, high], btype="bandpass", fs=RATE, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def sine(freq):
    return np.sin(np.cumsum(freq) * TAU / RATE)


class Sea:
    def __init__(self, shape):
        self.rng = np.random.default_rng(1934)
        self.direct = np.zeros(shape, "f")
        self.room = np.zeros_like(self.direct)

    def noise(self, t, low, high):
        raw = resonant(self.rng.standard_normal(len(t)), low, high)
        return raw / max(.00001, raw.std())

    def lay(self, start, mono, pan=0, wet=.18):
        pos = round(start * RATE)
        n = min(len(mono), len(self.direct)-pos)
        if n < 2:
            return
        angle = (np.clip(pan, -1, 1)+1) * (math.pi/4)
        if not np.isscalar(angle):
            angle = angle[:n]
        note = mono[:n].copy()
        mute = min(n//3, 300)
        note[-mute:] *= np.linspace(1, 0, mute)
        for side, scale in enumerate((np.cos(angle), np.sin(angle))):
            self.direct[pos:pos+n, side] += note * scale
            if wet:
                self.room[pos:pos+n, side] += note * scale * wet

    def bell(self, at, hz, strength, pan, span=3.65):
        t = seconds(span)
        sound = np.zeros_like(t)
        for ratio, level, decay in ((1,1,.37),(1.002,.42,.29),(2.013,.28,.18),
                                     (2.752,.13,.14),(4.11,.068,.11),(6.315,.038,.044)):
            hz_part = hz * ratio
            sound += level * np.sin(TAU*hz_part*t-.17) * np.exp(-t/(span*decay))
        sound += self.noise(t,2400,6900)*.22*np.exp(-t/.009)
        self.lay(at, sound * fade(t,.002) * strength, pan, .54)

    def call(self, start, length, pitches, gain, pan):
        t = seconds(length)
        u = t / length
        steps = np.linspace(0, 1, len(pitches))
        tones = np.interp(u,steps,pitches)
        tones = ndimage.uniform_filter1d(tones, round(.18*RATE))
        # Slow glissando, pitch flutter and a breathy octave that blooms at the apex.
        tones *= 1+.009*np.sin(24*t+.89)+.004*np.sin(38*t)+.002*self.noise(t,2,11)
        ph = TAU/RATE*np.cumsum(tones)
        song = .79*np.sin(ph)+.45*np.sin(2*ph+.6)+.12*np.sin(3*ph+.2)
        song += .41*np.sin(ph*.5)*fade(u,.35)
        song += .097*np.sin(4*ph+np.sin(8*t)) * fade(.87-u,.43)
        song += .067*self.noise(t,142,536)
        level = fade(u,.27)*fade(1-u,.43)*(1+.06*np.cos(8*t+.8))
        self.lay(start, song*gain*level, pan*(1-1.6*u), .79)

    def shore(self, start, length, gain, size=1, below=False):
        t = seconds(length)
        ramp = fade(t,.55)*fade(length-t,.86)
        for side in (-1,1):
            phase = TAU*t/(size*3.5) + side*.67
            tide = (.54+.46*np.sin(phase+.55*np.sin(phase*.675)))**2
            spray = .7+.3*np.sin(phase*1.71+.82)
            edge = .79 + .21*self.noise(t,2,12)
            wave = self.noise(t,42,271)*.63 + .65*self.noise(t,160,754)
            texture = self.noise(t,860,3840) * .22 + self.noise(t,3500,11000) * .09
            wet = wave*(.43+.57*tide) + texture*edge*(spray*.42+.76*tide)
            if below:
                wet = resonant(wet,46,433,3)
            self.lay(start, wet*ramp*gain, side*.87, 0)

    def scatter(self, start, span, gain, count=42, pan=0):
        # Tiny upward pitch bends from bubbles of different radii.
        for _ in range(count):
            hz = np.exp(self.rng.uniform(math.log(219),math.log(2000)))
            attack = self.rng.uniform(.002,.009)
            decay = self.rng.uniform(.021,.082)*(690/hz)**.34
            t = seconds(decay*5.8)
            y = sine(hz*(1+.25*fade(t,decay*1.7)))
            amp = gain*self.rng.uniform(.14,1)*(520/hz)**.43
            when = start + span*(self.rng.random()**1.83)
            self.lay(when, y*amp*fade(t,attack)*np.exp(-t/decay),
                     pan+self.rng.uniform(-.68,.68),.25)

    def splash(self, hit, gain, pan=0, length=1.65, below=False):
        t = seconds(length)
        for side in (-1,1):
            bass = self.noise(t,56,444)*.84
            top = self.noise(t,780,6040)*.29
            foam = self.noise(t,325,1290)*.47
            texture = .75+.28*self.noise(t,3,29)
            burst = fade(t,.024)*np.exp(-t/(length*.081))
            tail = fade(t,.18*length) * np.exp(-t/(length*.29)) * texture
            water = (burst+.75*tail)*bass + (burst+.92*tail)*(foam+top)
            if below:
                water = resonant(water,54,603,3)
            self.lay(hit+.016*side,water*gain,pan+side*.39,.22)

    def swell(self, at, length, gain, pan=.73):
        t = seconds(length+.63)
        v = t-length
        k = fade(t,length)
        env = np.exp(-abs(v)*np.where(v<0,3.6/length,8.5))*fade(t,.38*length)
        chord = self.noise(t,75,350)*.64 + self.noise(t,460,1660)*k*.47
        chord += self.noise(t,2600,7200)*k**3*.18
        chord += sine(58+32*k+21*fade(t,length*.79))*.53
        self.lay(at-length, chord*env*gain, pan*np.tanh(v*5), .36)

    def strike(self, at, hz, gain, pan=0, duration=2.75):
        t = seconds(duration)
        impact = sine(hz+89*np.exp(-t/.026)+13*np.exp(-t/.163))
        impact += .34*sine(2*hz+.5+79*np.exp(-t/.067))
        impact += .52*self.noise(t,61,137)*np.exp(-t/.33)
        impact += .48*self.noise(t,225,2230)*np.exp(-t/.026)
        impact += .164*self.noise(t,41,204)
        mass = np.exp(-t/(.23*duration)) * fade(t,.005)
        self.lay(at,impact*gain*mass,pan,.36)

    def wood(self, at, gain, pan, hz=221):
        t = seconds(.42)
        rattle = .53*self.noise(t,610,2030)*np.exp(-t/.018)
        for multiple, level in ((1,.87),(1.71,.48),(3.03,.26),(4.45,.14)):
            rattle += level * np.sin(TAU*t*hz*multiple)*np.exp(-t/(.067/multiple))
        self.lay(at,rattle*gain*fade(t,.0013),pan,.18)

    def winch(self, start, length, gain, pan, hz):
        t = seconds(length)
        flicker = .71+.29*np.sin(t*91+.63*np.sin(17*t))
        strain = sine(hz*(1+.06*np.sin(12*t)+.04*np.cos(6*t)-.32*t/length))
        strain += self.noise(t,159,513)*.62 + self.noise(t,680,1138)*.31
        self.lay(start, strain*gain*fade(t,.13)*fade(length-t,.16)*flicker,pan,.19)
        stamp = start
        while stamp<start+length:
            self.wood(stamp,gain*self.rng.uniform(.59,1.4),pan,hz*1.48)
            stamp += self.rng.uniform(.053,.127)

    def finish(self):
        t = seconds(3.1)
        for i in range(2):
            ir = self.noise(t,118,5500) * np.exp(-t/.51) * fade(t-.03,.036)
            ir /= np.linalg.norm(ir)
            send = .76*self.room[:,i]+.57*self.room[:,1-i]
            self.direct[:,i] += signal.oaconvolve(send,ir.astype("f"))[:len(send)]
        return self.direct


def play(fx):
    # A pair of bells across the water. The second note is much farther away.
    fx.shore(0,4.93,.033,.74)
    fx.bell(.35,987.77,.069,-.49)
    fx.bell(.92,1479.98,.033,-.38)
    fx.bell(2.13,493.88,.054,.57,4.6)
    fx.splash(2.63,.031,-.41,.76)
    fx.swell(4,1.39,.064,-.48)
    fx.shore(3.56,5.17,.043,1.41,True)
    fx.strike(4,61.73,.151)
    fx.call(4.16,3.7,[127,152,228,247,235,185,175],.09,.51)
    fx.shore(7.18,7.65,.024,1.45)
    fx.wood(8.14,.068,-.34,264)
    fx.bell(8.49,587.33,.038,-.61)
    fx.bell(10.42,880,.031,.33)
    fx.swell(12,1.24,.052,-.59)
    fx.swell(13.42,.32,.042)
    fx.splash(13.91,.037,.51,.76)
    fx.shore(13.2,14.5,.038,1.03)
    fx.winch(15.32,.76,.044,.29,216)
    fx.swell(17.03,.78,.096,-.59)
    fx.strike(17.06,49,.132)
    fx.swell(19.94,2.25,.134)
    fx.strike(20,36.71,.32)
    fx.bell(21.52,587.33,.053,-.4)
    fx.splash(23.96,.122,.43,1.85)
    fx.swell(24,.95,.078,-.81)

    # The cast, tension of the line, six rotations and a huge rising gate.
    fx.swell(27.13,.41,.121)
    fx.splash(27.66,.14,-.11,.73)
    fx.scatter(27.64,.7,.047,16,.18)
    fx.shore(27.71,2.15,.067,.63,True)
    fx.swell(29.51,.65,.085,-.7)
    fx.wood(29.8,.182,.26,246)
    fx.winch(29.82,1.92,.058,.36,327)
    fx.splash(30.92,.104,-.22,1.17)
    fx.swell(31.99,.63,.11)
    for index,pan in enumerate((0,.26,-.31,0,0,0)):
        stamp = 32.25+.35*index
        fx.wood(stamp,.2,pan,263-14*index)
        fx.wood(stamp+.072,.115,pan+.04,569-19*index)
        fx.bell(stamp+.036,(440,554,659,740,880,1175)[index],.044,pan,.71)
    fx.bell(34.01,587.33,.107,0,2.33)
    fx.swell(35,1.12,.11)
    fx.shore(34.27,12.39,.051,.77)
    fx.winch(35,1.48,.054,-.32,148)
    fx.strike(36.53,61.7,.29)
    fx.winch(36.55,1.69,.082,.24,117)
    fx.swell(38.56,1.27,.144,-.47)
    fx.strike(38.53,49,.213)
    fx.splash(40.01,.105,.59,1.71)
    fx.bell(40.41,880,.076,-.21)
    fx.swell(41.98,.78,.091)
    fx.strike(42,55,.215)

    # The identical bow crosses the colour boundary in both worlds.
    fx.swell(44.48,1.08,.088,.87)
    fx.swell(46.53,1.35,.151,.94)
    fx.bell(46.44,987.77,.106,-.6)
    fx.bell(46.69,493.88,.098,.57)
    fx.strike(46.53,49,.196)
    fx.shore(46.21,6.24,.034)
    fx.swell(48.48,1.05,.084,-.62)
    fx.call(48.48,3.68,[134,123,173,185,208,194,141],.08,.46)
    fx.winch(51.15,.74,.037,-.34,186)
    fx.swell(52.42,1.46,.116,-.13)
    fx.splash(52.4,.154,0,1.2,True)
    fx.scatter(52.42,1.33,.043)
    fx.shore(52.12,8.01,.057,1.25,True)
    fx.scatter(54.02,1.78,.024,19,-.38)
    fx.strike(56,49,.114)
    fx.bell(56.63,1174.66,.063,-.33,1.5)
    fx.scatter(56.84,2.45,.023,25,.48)
    for i,amp in enumerate((.118,.053,.027,.016)):
        t = seconds(.55)
        ping = sine(881-41*fade(t,.27)) * fade(t,.007) * np.exp(-t/.132)
        fx.lay(57.235+i*.245,ping*amp,.43*(-1)**(i+1),.56)
    fx.wood(59.139,.12,.59,217)
    for j,note in enumerate((659.26,783.99,987.77,1318.51)):
        fx.bell(59.17+.075*j,note,.068,.55-.23*j,2.64)
    fx.swell(60,1.27,.124)
    fx.splash(60,.083,-.35,.98)
    fx.shore(59.77,5.23,.037,.89)
    fx.bell(60.23,987.77,.066,.58)
    fx.bell(62.47,440,.076,-.37,2.71)

    # Leave the performance clear. Dragon flight cuts into the racing line.
    fx.swell(63.95,1.58,.103)
    fx.strike(64,36.71,.24)
    fx.swell(67.94,1.04,.093)
    fx.strike(68,49,.335)
    fx.shore(67.61,12.97,.056,.68)
    fx.splash(68.12,.154,-.42,2.3)
    fx.call(67.95,3.85,[259,318,392,345,395,322,242],.114,-.77)
    fx.swell(70.24,1.51,.081)
    fx.splash(71.06,.145,.38,1.89)
    fx.swell(71.99,.65,.132,.83)
    fx.strike(72.01,61.73,.36)
    fx.swell(73.48,.62,.144,-.75)
    fx.strike(73.91,41.2,.397,.18)
    fx.splash(73.96,.163,.36,1.75)
    fx.strike(74.218,41.2,.175,-.38,1.62)
    fx.swell(75.49,.82,.118)
    fx.bell(76.02,783.99,.082,.42,1.8)
    fx.strike(76.73,49,.219)
    fx.swell(77.55,1.16,.13,-.91)
    fx.strike(77.77,46.25,.32)
    fx.bell(77.83,739.99,.114,-.61,1.86)
    fx.splash(78.5,.118,0,1.46)
    fx.swell(79.98,1.58,.173,-.32)
    fx.strike(80,46.25,.344,0,1.07)

    # Near silence. An isolated drop, a large whale, then the reply.
    fx.scatter(80.68,.018,.042,1)
    t = seconds(.83)
    drop = sine(520+470*fade(t,.113))*np.exp(-t/.089)*fade(t,.002)
    fx.lay(80.685,drop*.126,.12,.67)
    fx.shore(81.35,5.57,.023,1.46)
    fx.call(81.69,4.13,[76,84,111,123,124,93,89,69],.112,-.39)
    fx.bell(83.43,987.77,.046,.53)
    fx.swell(85.998,1.43,.124,-.34)
    fx.strike(86.003,36.71,.462)
    fx.shore(85.83,15.22,.061,.68)
    fx.splash(86.31,.211,.08,3.76)
    fx.call(86.01,4.03,[114,146,164,220,245,198,115],.156,.43)
    fx.swell(88.968,1.06,.131)
    fx.strike(89.01,49,.334)
    fx.splash(89.23,.139,-.45,2.44)
    fx.swell(91.46,.97,.124,-.74)
    fx.strike(91.55,61.73,.254)
    fx.call(91.21,4.78,[97,107,146,164,168,152,98,82],.181,-.53)
    fx.swell(94,1.57,.153)
    fx.strike(94,49,.413)
    fx.bell(94.09,987.77,.078,.53)
    fx.splash(94.37,.153,-.7,2.42)
    fx.call(94.52,4.22,[153,164,220,247,225,171,152],.124,.51)
    fx.strike(96.09,49,.27)
    fx.splash(96.89,.21,.38,3.66)
    fx.strike(97.14,49,.29,.32)
    fx.splash(98.83,.154,-.23,2.03)
    fx.swell(100.47,1.03,.11,-.72)
    fx.swell(101.97,1.71,.193,0)
    fx.strike(102,36.71,.525,0,4.25)
    fx.bell(102.108,587.33,.096,-.42,4.83)
    fx.bell(102.43,1174.66,.064,.43,5.23)
    fx.swell(105.27,1.83,.055)
    fx.call(106.11,3.61,[123,147,136,110,82],.067,.37)

    # Coda. The birds trade places right on the double chime.
    fx.shore(109.38,6.72,.023,.79)
    fx.bell(110.31,493.88,.049,-.44,3.87)
    fx.swell(113.86,.54,.041)
    fx.bell(114,987.77,.057,.38,2.12)
    fx.bell(114.19,493.88,.046,-.41,2.88)


def master(music, effects):
    t = seconds(len(music)/RATE)
    gain = np.interp(t,[0,8,16,34,38,48,52,60,64,73,80,82,85,86,101,103,110,116],
                     [1.06,1.11,1,1,.98,.97,1.06,1.05,.98,.96,1,1,1.02,.92,.92,1,1.08,1.1])
    mix = music * gain[:,None] + effects
    mix = signal.sosfilt(signal.butter(2,28,"highpass",fs=RATE,output="sos"),mix,axis=0)
    # Smooth the upper strings. Keep the fastest transients and the stereo image intact.
    mix -= .119*resonant(mix,2350,8120)
    rms = np.sqrt(np.maximum(0,ndimage.uniform_filter1d((mix**2).mean(axis=1),int(.25*RATE))))
    level = 20*np.log10(rms+.000001)
    trim = -3.65 - .253*np.maximum(0,level+16)
    mix *= (10**(trim/20))[:,None]
    # Linked look-ahead peak guard, 8 ms attack and 76 ms relaxation.
    peaks = np.abs(mix).max(axis=1)
    guard = ndimage.maximum_filter1d(peaks,int(.10*RATE),origin=int(.032*RATE))
    limiter = ndimage.uniform_filter1d(np.minimum(1,.835/(guard+.00001)),int(.016*RATE))
    mix *= limiter[:,None]
    mix *= (fade(t,.137)*fade(t[-1]-t,.892))[:,None]
    return mix.astype("f")


if __name__=="__main__":
    sr, score = wavfile.read(WORK/"score.wav")
    assert sr==RATE and score.shape == (116*RATE,2)
    sound = Sea(score.shape)
    play(sound)
    print_mix = master(score,sound.finish())
    assert np.isfinite(print_mix).all() and np.abs(print_mix).max()<.86
    wavfile.write(WORK/"mix.wav",RATE,print_mix)
    print("Stereo master:",len(print_mix)/RATE,"seconds, peak",round(float(np.abs(print_mix).max()),3))
