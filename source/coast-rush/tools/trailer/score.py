"""Synthesize an original 60-second score for the COAST RUSH trailer.

Run from the game root with Python, NumPy and SciPy:
    python tools/trailer/score.py [output/trailer/score.wav]
Tempo is 120 BPM. The sound sources and room responses are generated locally.
"""

import argparse
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

RATE = 48000
DURATION = 60
TAU = 2 * np.pi

# Each row moves from the bass to a playable close voicing.
CHORDS = {
    "Dm": (38, [50, 57, 60, 64, 65, 69]),
    "Bb": (34, [46, 53, 57, 60, 62, 65]),
    "F": (41, [53, 57, 60, 64, 67, 69]),
    "C": (36, [48, 55, 58, 62, 64, 67]),
    "Gm": (43, [50, 55, 58, 62, 65, 69]),
    "A": (33, [45, 52, 55, 61, 64, 70]),
}
PROGRESSION = """
Dm Bb F C Dm A
Dm Bb F C Dm Bb A
Gm Bb F C Dm
Bb A
Dm Bb F C Gm Bb A
Dm Bb Dm
""".split()

# Relative beat, MIDI pitch, duration in beats, strength.
OPENING = [
    (0, 62, 2.5, .93), (2.5, 65, .8, .72), (3.5, 69, .75, .71),
    (4, 67, 2.1, .84), (6.5, 65, 1.4, .74), (8, 64, 1.5, .66),
    (9.75, 60, 1.8, .60), (12.25, 62, 2.75, .75), (15.5, 67, .48, .66),
    (16, 69, 1.6, .84), (18, 72, .7, .78), (19, 74, .65, .80),
    (20, 73, 2.45, .88), (23, 76, .56, .79), (23.5, 79, .4, .78),
]
DROP = [
    (0, 74, 2.3, .92), (2.5, 77, .8, .86), (3.5, 81, .5, .91),
    (4, 79, 2.3, .92), (6.5, 77, 1.3, .83),
    (8, 76, 1.7, .83), (10, 72, .8, .71), (11, 69, .8, .76),
    (12, 67, 1.9, .82), (14, 72, .75, .82), (15, 76, .85, .87),
    (16, 81, 2.3, .98), (18.5, 84, .75, .88), (19.5, 81, .56, .77),
    (20, 77, 2.7, .91), (23, 74, .85, .83),
    (24, 73, 2, .89), (26, 76, .72, .87), (27, 79, .6, .78),
]
BREAK = [
    (0, 67, 2.4, .84), (2.75, 69, .9, .65), (4, 70, 3, .83),
    (7.5, 74, .4, .62), (8, 72, 2.5, .90), (10.75, 69, 1.1, .79),
    (12, 67, 2.9, .84), (15, 64, .85, .68), (16, 65, 1.4, .86),
    (17.5, 69, .9, .79), (18.5, 74, 1.3, .94),
]
CLIMAX = [
    *DROP[:14],
    (20, 77, 1.3, .97), (21.5, 79, .7, .78), (22.5, 81, .72, .88),
    (23.5, 82, .42, .85), (24, 85, 2.5, 1), (26.75, 82, .55, .81),
    (27.5, 81, .43, .79),
]


def smooth(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def clock(seconds):
    return np.arange(int(seconds * RATE), dtype=np.float32) / RATE


def pitch(note):
    return 440 * 2 ** ((note - 69) / 12)


def amp_db(value):
    return 20 * np.log10(max(float(value), 1e-10))


def edge(time, attack=.01, release=.08):
    return smooth(time / attack) * smooth((len(time) / RATE - time) / release)


def filter_audio(data, frequency, kind, order=2):
    coefficients = signal.butter(order, frequency, kind, fs=RATE, output="sos")
    return signal.sosfilt(coefficients, data).astype(np.float32)


class Score:
    def __init__(self):
        self.rng = np.random.default_rng(174120)
        shape = (DURATION * RATE, 2)
        self.dry = np.zeros(shape, dtype=np.float32)
        self.room = np.zeros(shape, dtype=np.float32)
        self.kicks = []

    def put(self, at, values, volume, pan=0, room=0):
        frame = round(at * RATE)
        start = max(0, frame)
        stop = min(frame + len(values), len(self.dry))
        if start >= stop:
            return
        segment = values[start - frame:stop - frame]
        if segment.ndim == 1:
            balance = np.array([np.cos((pan + 1) * np.pi / 4),
                                np.sin((pan + 1) * np.pi / 4)], dtype=np.float32)
            segment = segment[:, None] * balance
        self.dry[start:stop] += segment * volume
        if room:
            self.room[start:stop] += segment * (room * volume)

    def pad(self, at, notes, duration, level, wide=True, swell=.57):
        time = clock(duration + .53)
        for index, note in enumerate(notes):
            f = pitch(note)
            phase_offset = self.rng.uniform(0, TAU)
            pan = (-.5, .26, -.22, .6, -.44, .38)[index % 6] * (.87 if wide else .48)
            sig = np.zeros_like(time)
            for voice, cents in enumerate((-10, -.9, 8)):
                rate = f * 2 ** (cents / 1200)
                drift = .15 * np.sin(TAU * (voice + 2) * .191 * time + phase_offset)
                phase = TAU * rate * time + drift + voice + phase_offset
                string = np.sin(phase) + .33 * np.sin(2 * phase + .8)
                string += .22 * np.sin(3 * phase + .3) + .12 * np.sin(4 * phase)
                string += .12 * np.sin(5 * phase + np.sin(TAU * .43 * time))
                string += .046 * np.sin(7 * phase) + .042 * np.sin(8 * phase)
                sig += string * (1 + .12 * np.sin(TAU * .23 * time + voice))
            env = edge(time, swell + .032 * index, .58)
            env *= .83 + .17 * np.sin(time * np.pi / (duration + .53))
            self.put(at + .02 * (index % 3), sig * env, level / (len(notes) * .71), pan, .36)

    def piano(self, at, note, duration, level, pan=0):
        f = pitch(note)
        time = clock(duration + .69)
        body = np.zeros_like(time)
        for string, cents in enumerate((-.3, -3.4, 2.7)):
            for i, amp in enumerate([1, .64, .28, .21, .125, .09, .049, .021], 1):
                rate = f * i * 2 ** (cents / 1200) * np.sqrt(1 + .00027 * i * i)
                decay = (.48 + .69 * i) * (1 + .0016 * (note - 69) ** 2)
                body += amp * np.sin(time * TAU * rate + string * .64 + i * .72) * np.exp(-decay * time)
        tap = filter_audio(self.rng.standard_normal(len(time)), (520, 5000), "bandpass")
        body = body * .275 + tap * .18 * np.exp(-192 * time)
        self.put(at, body * edge(time, .0026, .41), level, pan, .49)

    def lead(self, at, note, duration, level, wide, glide=0):
        f = pitch(note)
        time = clock(duration + .28)
        vibrato = .11 * smooth(time / .65) * np.sin(time * TAU * 5.14)
        sweep = TAU * (f * glide / 100) * .062 * (1 - np.exp(-time / .062))
        envelope = edge(time, .07 if duration > .5 else .03, .29)
        envelope *= .93 + .07 * np.sin(time * TAU * .39)
        # The independent phases let the middle remain focused as the edges widen.
        for detune, pan, gain in [(0, 0, .82), (-8, -.7, .32), (7.5, .69, .33)]:
            phase = TAU * f * 2 ** (detune / 1200) * time + vibrato + sweep
            opening = .62 + .38 * smooth(time / .38)
            tone = (
                np.sin(phase)
                + .34 * np.sin(2 * phase + .22)
                + opening * (.23 * np.sin(3 * phase + 1.12) + .109 * np.sin(4 * phase + .74))
                + opening ** 2 * (.07 * np.sin(5 * phase) + .038 * np.sin(7 * phase - .6))
            )
            voice = tone * envelope
            self.put(at, voice, level * gain * (wide if pan else 1), pan, .31)
            if not pan and duration < .9:
                self.put(at + .375, voice, .115 * level, -.49, .24)
                self.put(at + .75, voice, .064 * level, .48, .20)

    def bass(self, at, note, duration, level, open_filter, short):
        time = clock(duration + .12)
        f = pitch(note)
        phase = TAU * time * f + .25 * np.exp(-time * 18) * np.sin(time * TAU * 27.1)
        timbre = (.74 + .24 * np.exp(-time * 3)) * open_filter
        body = np.sin(phase) * .86 + .38 * np.sin(phase * 2 - .43)
        body += timbre * (.49 * np.sin(phase * 3 + .44) + .208 * np.sin(phase * 4))
        body += timbre * .091 * (np.sin(phase * 7) - .42 * np.sin(phase * 9))
        env = edge(time, .011, .11) * np.exp((-2.7 if short else -.46) * time)
        # Drop the bass briefly after every kick. Keep the long sustained notes alive.
        for hit in self.kicks:
            if at - .28 < hit < at + duration + .12:
                rel = time - (hit - at)
                env *= 1 - .43 * np.exp(-np.maximum(0, rel) * 31) * smooth((rel + .012) / .02)
        self.put(at, body * env, level)
        air = (.49 * np.sin(phase * 4 + time * 3) + .23 * np.sin(phase * 6 - time * 9)) * timbre
        self.put(at, air * env, level * .29, -.56, .08)
        self.put(at, -air * env, level * .21, .56, .08)

    def arp(self, at, note, level, pan, long=False):
        time = clock(.62 if long else .33)
        f = pitch(note)
        phase = TAU * f * time
        bright = .9 * np.exp(-time * 10.4)
        instrument = np.sin(phase + bright * np.sin(phase * 1.99))
        instrument += .45 * np.sin(phase * 1.0028 - .2) + .14 * np.sin(3 * phase)
        instrument += .22 * np.sin(phase * 2 + .7) * bright
        env = edge(time, .009, .1) * np.exp(-time * (4.9 if long else 9.0))
        self.put(at, instrument * env, level, pan, .37)
        self.put(at + .375, instrument * env, level * .19, -pan, .16)

    def kick(self, at, level):
        time = clock(.51)
        phase = TAU * (46 * time + 71 * .021 * (1 - np.exp(-time / .021)))
        skin = .92 * np.sin(phase) + .25 * np.sin(2 * phase + .5) * np.exp(-14 * time)
        click = filter_audio(self.rng.standard_normal(len(time)), (680, 6200), "bandpass")
        self.put(at, (skin * np.exp(-12 * time) + click * .21 * np.exp(-135 * time))
                 * edge(time, .0033, .04), level)
        self.kicks.append(at)

    def snare(self, at, level, sharp=True):
        time = clock(.30 if sharp else .45)
        noise = self.rng.standard_normal(len(time))
        crack = filter_audio(noise, (1400, 10000), "bandpass") * np.exp(-17 * time)
        wires = filter_audio(noise, (660, 3800), "bandpass") * np.exp(-8.0 * time)
        modes = np.sin(TAU * 184 * time + .45) * np.exp(-25 * time)
        modes += .36 * np.sin(TAU * 299 * time) * np.exp(-46 * time)
        snare = (.76 * modes + .66 * crack + .43 * wires) * edge(time, .0026, .07)
        self.put(at, snare, level, 0, .29)
        self.put(at + .013, snare, level * .18, -.57, .51)
        self.put(at + .014, -wires * edge(time), level * .20, .48, .50)

    def hat(self, at, level, opened, pan):
        time = clock(.43 if opened else .108)
        transients = self.rng.standard_normal(len(time))
        bright = filter_audio(transients, (5100, 11800), "bandpass")
        ring = np.zeros_like(time)
        for i, f in enumerate((4850, 6844, 7380, 8467, 9269, 11241)):
            ring += np.sin(TAU * f * time + (1.23 * i)) * (.2 + .1 * np.sin(TAU * (i + 7) * time))
        envelope = edge(time, .0014, .04) * np.exp((-9.5 if opened else -50) * time)
        self.put(at, (bright + .15 * ring) * envelope, level, pan, .25)

    def tom(self, at, note, level, pan=0, soft=False):
        time = clock(.65 if soft else .52)
        f = pitch(note)
        phase = TAU * (f * time + 37 * .018 * (1 - np.exp(-time / .018)))
        drum = np.sin(phase) + .35 * np.sin(1.46 * phase - .5) * np.exp(-17 * time)
        drum += .2 * np.sin(2.45 * phase + .34) * np.exp(-22 * time)
        bump = filter_audio(self.rng.standard_normal(len(time)), (350, 1800), "bandpass")
        drum = drum * np.exp(-time * (6.5 if soft else 10)) + bump * .24 * np.exp(-time * 38)
        self.put(at, drum * edge(time, .0035, .09), level, pan, .37)

    def impact(self, at, level, long=False):
        duration = 2.6 if long else 1.65
        time = clock(duration)
        phase = TAU * (36 * time + 27 * .10 * (1 - np.exp(-time / .10)))
        self.put(at, np.sin(phase) * edge(time, .012, .46) * np.exp(-5.4 * time), level * .65, 0, .05)
        raw = self.rng.standard_normal((len(time), 2))
        for pan, channel in [(-.63, 0), (.63, 1)]:
            dark = filter_audio(raw[:, channel], (88, 1180), "bandpass")
            air = filter_audio(raw[:, channel], (1300, 8300), "bandpass")
            body = dark * 1.14 * np.exp(-time * 3) + air * .35 * np.exp(-3.9 * time)
            body *= edge(time, .011, .42) * (1 + .17 * np.sin(TAU * 23 * time + pan))
            self.put(at, body, level * .64, pan, .47)

    def rise(self, at, duration, level, pitch_floor=148):
        time = clock(duration)
        x = time / duration
        phase = TAU * pitch_floor * (time + duration * (.9 * x ** 3 + .7 * x ** 5))
        for pan in (-.68, .68):
            raw = self.rng.standard_normal(len(time))
            low = filter_audio(raw, (150, 1200), "bandpass")
            high = filter_audio(raw, (930, 5200), "bandpass")
            howl = .13 * np.sin(phase + pan * 1.22) + .09 * np.sin(1.5 * phase + 1.1)
            envelope = smooth(x) ** 1.65 * smooth((1 - x) / .028)
            flutter = .78 + .22 * np.sin(TAU * (3.1 * time + (duration / 2) * x ** 4))
            texture = (.73 * low * (1 - x) + .65 * high * x + howl) * envelope * flutter
            self.put(at, texture, level, pan, .30)

    def rhythm(self, bar, intensity, root):
        at = 2 * bar
        final = bar >= 20
        kick_times = (0, .75, 1.25, 1.5) if final and bar % 2 else (0, .5, 1, 1.5)
        for j, hit in enumerate(kick_times):
            self.kick(at + hit, intensity * [1, .86, .98, .89][j])
        for hit in (.5, 1.5):
            self.snare(at + hit + .012, .56 * intensity)
        if bar % 4 in (2, 3):
            self.snare(at + 1.38, .19 * intensity)
        for j in range(8 if not final else 16):
            step = (j % (2 if not final else 4))
            if step in (0, 1) or final:
                hit = j / (4 if not final else 8) + (.012 if j % 2 else 0)
                accent = 1.07 if j % (2 if not final else 4) == (1 if not final else 2) else .46
                pan = -.31 if j % 3 else .4
                self.hat(at + hit, intensity * .212 * accent, accent > 1 and (j + bar) % 3 != 0, pan)
        if bar in (8, 10, 11, 12, 21, 23, 24, 25, 26):
            for index, (hit, delta) in enumerate([(1.25, 14), (1.50, 8), (1.75, 3)]):
                self.tom(at + hit, root + delta, intensity * (.31 + .07 * index), (-.45, .1, .53)[index])
        for index, position in enumerate((0, .37, .75, 1, 1.37, 1.75)):
            note = root + ((12 if index in (2, 5) else 0) if root <= 41 else (7 if index in (2, 5) else 0))
            self.bass(at + position, note, (.23, .27, .17)[index % 3], intensity * .47,
                      .92 if final else .67, True)

    def write(self, output):
        # Cross-fed late reflections and independently distributed early taps.
        lengths = (.73, .79)
        for channel, seconds in enumerate(lengths):
            t = clock(seconds)
            room = self.rng.standard_normal(len(t), dtype=np.float32)
            room = filter_audio(room, (470, 4650), "bandpass")
            room *= np.exp(-t * 6.2) * smooth(t / .038)
            room *= .18 / np.sqrt(np.sum(room * room))
            for ti, level in [(.018 + .006 * channel, .15), (.049 + .011 * channel, .12),
                              (.093 + .008 * channel, .11), (.172 + .012 * channel, .07),
                              (.243 - .015 * channel, -.044)]:
                room[int(ti * RATE)] += level
            bus = self.room[:, channel] * .75 + self.room[:, 1 - channel] * .25
            self.dry[:, channel] += signal.fftconvolve(bus, room, "full")[:len(bus)]
        # Give the breakdown a gentle separation, holding the score tail clear for the title.
        time = clock(DURATION)
        self.dry *= (smooth(time / .24) * smooth((DURATION - time) / 2.25))[:, None]
        for channel in range(2):
            self.dry[:, channel] = filter_audio(self.dry[:, channel], 28, "highpass")
        peak = np.max(np.abs(self.dry))
        master = np.tanh(self.dry * (1.25 / peak))
        master *= .685 / np.max(np.abs(master))
        output.parent.mkdir(exist_ok=True, parents=True)
        wavfile.write(output, RATE, np.round(master * 32767).astype(np.int16))
        print(f"{output} | {len(master) / RATE:.3f}s | {RATE} Hz stereo")
        print(f"Peak {amp_db(np.max(np.abs(master))):.2f} dBFS | RMS {amp_db(np.sqrt(np.mean(master ** 2))):.2f} dBFS")
        for start, stop in [(0, 6), (6, 12), (12, 26), (26, 36), (36, 40), (40, 54), (54, 60)]:
            band = master[start * RATE:stop * RATE]
            print(f"{start:2d}–{stop:2d}s RMS {amp_db(np.sqrt(np.mean(band ** 2))):.2f} dBFS")


def compose():
    score = Score()
    for i, name in enumerate(PROGRESSION):
        at = i * 2
        bass, voicing = CHORDS[name]
        racing = 6 <= i < 13 or 20 <= i < 27
        breakdown = 13 <= i < 18
        build = 3 <= i <= 5 or 18 <= i <= 19
        level = .082 if racing else .056 if build else .097 if breakdown else .071
        chords = voicing
        if i in (0, 1, 13, 14, 29):
            chords = voicing[1:]
        score.pad(at - .18, chords, 2.00 if i != 29 else 2.6, level,
                  swell=.44 if racing else .73)
        if racing:
            intensity = .174 if i < 20 else .223
            score.rhythm(i, intensity, bass)
            high = [n + 12 for n in voicing[1:]]
            for j, finger in enumerate([0, 2, 1, 4, 3, 1, 2, 4]):
                score.arp(at + j / 4, high[finger], (.027 if i < 20 else .039) * (1 - .32 * (j % 2)),
                          (.25, -.57, .67, -.28)[j % 4])
            if i in (6, 7, 10, 20, 21, 24, 26):
                score.pad(at, [bass + 12, voicing[0], voicing[1]], 1.48, .077,
                          wide=False, swell=.26)
        elif build:
            for j, offset in enumerate([0, .75, 1, 1.5, 1.75] if i in (5, 19) else [0, 1, 1.5]):
                score.tom(at + offset, bass + (12 if j % 2 else 0), .062 + .014 * j,
                          (-.3, .28, .09)[j % 3], True)
            score.bass(at, bass, 1.57, .082, .51, False)
            for j in range(8):
                if j == 5 and i < 5:
                    continue
                score.arp(at + j / 4, voicing[(j + 1) % len(voicing)] + (12 if j % 2 else 0),
                          .019 + .004 * (j % 3), .59 if j % 2 else -.57, i < 5)
        else:
            for j, index in enumerate((0, 1, 3, 2)):
                score.piano(at + (.07, .52, 1.05, 1.34)[j], voicing[index], .63, .015 + .006 * (j % 2),
                            (-.11, .41, -.29, .29)[j])
            if i in (0, 2, 13, 15, 17, 27, 29):
                score.bass(at + .10, bass, 1.6, .043 if breakdown else .049, .23, False)
    for beat, note, length, amount in OPENING:
        score.piano(beat / 2 + .053, note, length / 2, .10 * amount, .06)
        if beat > 16:
            score.lead(beat / 2, note + 12, length / 2, .040 * amount, .64, -3)
    for beat, note, length, amount in DROP:
        score.lead(12 + beat / 2, note, length / 2, .089 * amount, .75, -1.1)
        if length > 1.5:
            score.piano(12 + beat / 2, note - 12, length / 2, .041 * amount, -.24)
    for beat, note, length, amount in BREAK:
        score.piano(26 + beat / 2, note, length / 2, .079 * amount, -.24 if beat % 2 else .23)
        score.lead(26 + beat / 2 + .08, note + 12, length / 2, .032 * amount, .82, -2.6)
    for beat, note, length, amount in CLIMAX:
        score.lead(40 + beat / 2, note, length / 2, .107 * amount, 1.08, -1.6)
        score.lead(40 + beat / 2 + .027, note - 12, length / 2, .045 * amount, .89, -1.9)
        if length > .9 and beat not in (8, 24):
            score.piano(40 + beat / 2 + .02, note + 12, length / 2, .039 * amount, -.40)
    for beat, note, length, gain in [(0, 74, 3, .105), (.08, 62, 3, .079), (2.5, 77, 1.18, .063),
                                    (4, 76, 1.8, .062), (6.25, 72, 1.3, .054), (8, 74, 2.3, .076)]:
        score.piano(54 + beat / 2, note, length / 2, gain, .13 if beat % 2 else -.15)
        score.lead(54 + beat / 2, note, length / 2, gain * .42, .89, -1.8)
    for pos, duration, level, floor in [(.02, 1.94, .052, 75), (5.1, .89, .078, 102),
                                         (8, 3.91, .17, 140), (24.4, 1.55, .08, 165),
                                         (36, 3.93, .21, 118), (51.12, 2.83, .11, 89)]:
        score.rise(pos, duration, level, floor)
    for pos, level in [(0, .11), (6, .10), (12, .218), (16, .063), (20, .091), (26, .098),
                       (36, .115), (40, .229), (44, .112), (48, .091), (52, .11), (54, .235)]:
        score.impact(pos, level, long=pos in (0, 26, 54))
    for hit, root, gain in [(.0, 34, .14), (6, 37, .15), (12.0, 38, .13), (36, 41, .14),
                            (38, 40, .16), (39, 46, .10), (39.5, 44, .10), (39.75, 48, .082),
                            (40.0, 38, .14), (52, 40, .12), (53, 49, .12), (54, 38, .225)]:
        score.tom(hit, root, gain, .15 if hit % 2 else -.22, True)
    return score


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, default=Path("output/trailer/score.wav"), nargs="?")
    compose().write(parser.parse_args().output)
