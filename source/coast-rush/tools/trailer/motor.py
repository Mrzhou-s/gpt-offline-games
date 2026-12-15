"""Render the COAST RUSH trailer's vehicle and environment sounds from a shot list.

    python tools/trailer/motor.py [shots.json] [motor.wav]

Each shot has start/end in seconds, an fx ID, and v0/v1 in km/h.
"""
from pathlib import Path
import argparse
import json
import wave

import numpy as np
from scipy import signal

RATE = 48_000
DURATION = 60
TAU = 2 * np.pi
# Original sound-design profiles keyed by car ID. These describe the
# voice of each car in the trailer, rather than in-game engine specifications.
_RUMBLE = ((0, 1, 1, 0, 1, 0, 0, 1), .97, 86., .16)
_SIX = ((0, 1, 0, 1, 0, 1), 1.02, 118., .15)
_VOICES = {
    3: (_SIX[0], 1.04, 107., .07),  # Marlin, flowing midrange
    4: ((0, 1, 0, 1, 0), 1.02, 127., .12),  # Kaede, irregular rasp
    5: (_RUMBLE[0], 1.03, 92., .37),  # Prism, resonant intake whine
    6: (_SIX[0], .99, 123., .20),  # Linden, compact and warm
    7: (_RUMBLE[0], .84, 77., .10),  # Bison, low and throaty
    8: ((0, 1, 1, 0, 1, 0, 1, 0, 0, 1), 1.12, 113., .23),  # Lyra, high-rev
}

# Engine load, outside distance, high-frequency detail and time spent on the throttle.
VENTS = {
    "idle":   (.57, 0.0,  .55, .80),
    "launch": (1.04, 0.0, .92, .98),
    "race":   (.87, .11,  .85, .91),
    "boost":  (.93, .08,  .94, .99),
    "tunnel": (1.00, .14, .68, .88),
    "wet":    (.78, .11,  .75, .85),
    "cruise": (.46, .17,  .65, .63),
    "snow":   (.45, .24,  .52, .68),
    "drift":  (.93, .07,  .80, .78),
    "flyby":  (1.24, .14, .82, .94),
    "tail":   (1.06, .20, .60, .91),
}
DEFAULT_SPEED = {
    "idle": (0., 0.), "launch": (0., 95.), "race": (185., 231.),
    "boost": (210., 288.), "drift": (160., 143.), "flyby": (169., 206.),
    "tunnel": (180., 225.), "wet": (190., 241.), "cruise": (70., 84.),
    "snow": (58., 77.), "tail": (238., 259.), "air": (0., 150.),
    "sea": (0., 25.), "silent": (0., 0.),
}


def smoothstep(x):
    x = np.clip(x, 0., 1.)
    return x*x*(3.-2.*x)


def band(x, low, high=0., order=2):
    if high:
        kind, cutoff = "bandpass", (low, high)
    else:
        kind, cutoff = "lowpass", low
    return signal.sosfilt(signal.butter(order, cutoff, btype=kind, fs=RATE, output="sos"), x)


def sound_noise(rng, count, low, high, unit=True):
    noise = band(rng.normal(0, 1, count), low, high)
    if unit:
        noise /= max(1e-6, float(np.sqrt(np.mean(noise**2))))
    return noise


def stereo(mono, pan):
    """Constant-power panning, with pan in [-1, 1]."""
    angle = (np.asarray(pan) + 1.) * (np.pi / 4.)
    return np.column_stack((mono*np.cos(angle), mono*np.sin(angle)))


def echo(dry, taps, lowpass):
    wet = dry.copy()
    bounded = band(dry.T, lowpass)
    for delay, gain, cross in taps:
        count = round(delay * RATE)
        if count < len(dry):
            wet[count:] += gain * (bounded[:, :-count][::-1].T if cross else bounded[:, :-count].T)
    return wet


def gear_curve(t, speed, fx, throttle, phase):
    if fx == "idle":
        ping = .87*np.exp(-((t-phase*.25-.37)/.23)**2) + .76*np.exp(-((t-.97)/.31)**2)
        return 970 + 141*np.sin(TAU*3.4*t) + 2910*ping, .32 + .66*ping, np.empty(0)

    # The last gear remains proportional to speed. Lower gears give way rapidly at
    # the redline, with a short dip in load as the throttle is lifted for a shift.
    limits = np.array([43., 74., 111., 156., 202., 246., 295.])
    blends = smoothstep((speed[:, None]-limits[None, :-1]+.75)/1.5)
    gear = (1.-blends[:, 0])*limits[0]
    for index in range(1, len(limits)-1):
        gear += (blends[:, index-1]-blends[:, index])*limits[index]
    gear += blends[:, -1]*limits[-1]
    rpm = 950 + 6690*np.clip(speed/gear, 0., 1.12)
    if fx == "launch":
        rpm = np.maximum(rpm, 1275 + 3350*smoothstep((t+.075)/.27)*(1-smoothstep((t-.41)/.95)))
    if fx == "drift":
        rpm += 380*np.sin(TAU*(.87*t+.13))
    shifts = list(np.where(np.diff((speed[:, None]>limits[None, :-1]).astype(np.int8), axis=0).any(axis=1))[0]+1)
    # The threshold depends on vehicle speed even when a shot uses a non-linear speed ramp.
    times = t[np.array(shifts, dtype=int)]
    load = np.full_like(t, throttle)
    for when in times:
        center = t-when
        rpm -= 230*np.exp(-((center-.025)/.042)**2)
        load *= 1.-.67*np.exp(-((center-.02)/.047)**2)
    return rpm, load, times


def manifolds(t, rpm, load, detail, voice, rng):
    """Pulse waves from two exhaust banks and their unequal header lengths."""
    firing_order, pitch, cavity, whine = voice
    cylinders = len(firing_order)
    length = len(t)
    wear = sound_noise(rng, length, 45, 0.)
    crank = TAU*np.cumsum((pitch*rpm/120.)*(1. + .0037*wear))/RATE
    drive = np.zeros((length, 2))
    # Approximate the slightly different delays for the four cylinders on each bank.
    path = (0., .12, -.07, .08, .09, -.15, .06, -.09, .12, -.025)
    strength = (.98, 1., .94, .96, .9, .96, .95, .98, .92, .97)
    intake = whine*np.sin(crank*cylinders + .14*np.sin(crank*3))
    intake += .56*whine*np.sin(crank*11.42+.19*np.sin(crank*5.0))
    for harmonic in range(1, 44):
        spectral = np.exp(-(harmonic/(16. + 13.*detail))**1.28) / np.sqrt(harmonic)
        # Broad resonance followed by a duller second body at high revs.
        spectral *= .9 + .78*np.exp(-((harmonic-7.)/4.2)**2)
        for bank in (0, 1):
            coefficient = sum(
                strength[cylinder]*np.exp(-1j*harmonic*(TAU*cylinder/cylinders + path[cylinder]))
                for cylinder, pair in enumerate(firing_order) if pair == bank
            )
            if abs(coefficient) < 1e-4:
                continue
            drive[:, bank] += (8./cylinders) * spectral * abs(coefficient)*np.cos(
                harmonic*crank + np.angle(coefficient) - .06*harmonic**.92
            )
    drive = .57*np.tanh(drive*.66) + .22*drive
    motor = np.moveaxis(drive,1,0)
    drive += (.56*band(motor, cavity*.8, cavity*2.16) + .12*band(motor, 246, 387)).T
    drive += (.52*intake + .1*wear*np.cos((.5*cylinders)*crank + 1.1))[:,None]
    drive = signal.sosfilt(signal.butter(2, 45, "highpass", fs=RATE, output="sos"), drive.T).T
    return drive*(.31+.69*load[:,None]), crank


def acceleration_pop(t, shifts, rng, factor):
    result = np.zeros_like(t)
    for when in shifts:
        for delay, amount in ((.068, 1), (.112, .32)):
            pulse = t-when-delay
            live = (pulse>=0.) & (pulse<.135)
            if np.any(live):
                pt = pulse[live]
                snap = np.sin(TAU*(172.*pt-143.*pt*pt))*.57 + sound_noise(rng, len(pt), 120, 2250)*.43
                result[live] += factor*amount*snap*np.exp(-pt*41)*smoothstep(pt/.004)
    return result


def ambience(t, speed, fx, rng):
    tires = .24 + .76*np.clip(speed/235., 0., 1.36)**.80
    pressure = .26 + .74*np.clip(speed/250., 0., 1.49)**1.45
    if fx == "sea":
        breeze = (
            sound_noise(rng, len(t), 50, 480)*.021 +
            sound_noise(rng, len(t), 480, 2800)*.011
        )
        lap = .28 + .72*smoothstep(1.4*np.sin(TAU*(.083*t+.029*t*t)+.17)+.12)
        return stereo(lap*breeze, -.32)+stereo(.18*breeze, .57)
    mean = np.zeros((len(t), 2))
    road_grain = sound_noise(rng, len(t), 110, 1150) * .014 * tires
    road_body = sound_noise(rng, len(t), 62, 216) * .027 * tires
    if fx == "wet":
        grit = sound_noise(rng, len(t), 1550, 4900)
        road_grain = road_grain*.51 + .024*grit*tires
    if fx == "snow":
        road_body *= .74
        road_grain *= .49
    if fx == "drift":
        flutter = sound_noise(rng, len(t), 39, 0.)
        squeal_frequency = 719 + 193*np.sin(TAU*(.32*t+.04)) + 57*flutter
        phase = TAU/RATE*np.cumsum(squeal_frequency)
        friction = sound_noise(rng, len(t), 750, 4750)
        slip = smoothstep(t/.23)*(.52+.48*np.sin(t*10 + .13*np.sin(t*4.3))**2)
        friction += (.68*np.sin(phase) + .24*np.sin(1.637*phase))*slip
        mean += stereo(.061*friction*slip, .21+.32*np.sin(t*2.39))
    elif fx in ("air", "tail", "flyby"):
        road_grain *= .46
        road_body *= .38
    for side in (-1, 1):
        wind = sound_noise(rng, len(t), 55, 620) * .032
        wind += sound_noise(rng, len(t), 610, 4460) * (.014 if fx!="boost" else .025)
        clouds = .68 + .32*np.sin(t*1.72+side*.63 + .41*np.sin(t*3.46))
        mean += stereo(pressure*wind*clouds, side*.74)
    return mean + stereo(road_body + road_grain, .08)


def render_shot(row, sample_num, rng):
    start, end, fx = float(row["start"]), float(row["end"]), row.get("fx","race")
    if not (0 <= start < end <= DURATION + .0001) or fx not in DEFAULT_SPEED:
        raise ValueError(f"Invalid shot interval or sound effect: {row}")
    duration = end-start
    # A short perspective overlap prevents hard cut clicks. Moving sounds carry
    # further across the edit than a nearby wheel or isolated ignition.
    lead = min(start, .038)
    release = min(DURATION-end, .40 if fx in ("flyby","tunnel","sea","cruise") else .19)
    lo = round((start-lead)*RATE)
    hi = round((end+release)*RATE)
    t = np.arange(lo,hi)/RATE - start
    v0, v1 = [float(row.get(k, default)) for k,default in zip(("v0","v1"),DEFAULT_SPEED[fx])]
    if not np.isfinite([v0,v1]).all():
        raise ValueError(f"Invalid speed: {row}")
    v0, v1 = np.clip([v0,v1], 0, 388)
    u = np.clip(t/duration, 0., 1.)
    if fx in ("launch","boost"):
        progress = 1.-np.power(1.-u, 1.65)
    else:
        progress = .77*u + .23*smoothstep(u)
    speed = v0+(v1-v0)*progress
    # Resample recorded game telemetry at audio rate, including in-shot shifts.
    telemetry = row.get("telemetry")
    if telemetry is not None:
        clock = np.arange(len(telemetry))/60.
        speed = np.interp(t, clock, telemetry[:,0])
        slip = np.interp(t, clock, telemetry[:,5])
        jet = np.interp(t, clock, telemetry[:,4])
    fadein = .12 if fx in ("sea","cruise","snow","air") else .084
    attack = smoothstep((t+lead)/fadein)
    fadeout = smoothstep((duration+release-t)/(release+.125))
    if fx=="silent":
        return lo, np.zeros((len(t), 2))
    output = ambience(t, speed, fx, rng)
    if telemetry is not None and fx in ('tunnel','wet','race','boost'):
        skid = sound_noise(rng,len(t),800,4570)
        phase = TAU/RATE*np.cumsum(812+speed*.66+36*sound_noise(rng,len(t),26,0))
        output += stereo((.049*skid+.039*np.sin(phase))*slip, -.25)
        output += stereo(.045*jet*sound_noise(rng,len(t),950,3290), .31)
    if fx in VENTS and not (fx == "snow" and max(v0, v1) < 1.):
        gain, distance, detail, push = VENTS[fx]
        rpm, load, shifts = gear_curve(t, speed, fx, push, .6 + .23*(sample_num%5))
        doppler = np.ones_like(t)
        pan = (-1 if sample_num%2 else 1)*(.085 + .12*np.sin(t*.93+.5))
        proximity = np.ones_like(t)
        passing = fx in ("flyby","tail")
        if passing:
            center = duration*.47 if fx=="flyby" else duration*.17
            away = t-center
            velocity = np.clip(speed/3.6, 24., 97.)
            # The near peak and stereo movement are driven by the same moving point.
            approach = 4.0 + .036*velocity
            along = away*velocity*.57
            meters = np.hypot(approach, along)
            doppler = 343./(343.+velocity*along/meters)
            proximity = (.21 + .79*np.power(approach/meters,.93))*np.exp(-.114*np.abs(away))
            pan = .91*along/(meters+.6)*(-1 if sample_num%2 else 1)
        voice = _VOICES.get(row.get("car"), _RUMBLE)
        engine, crank = manifolds(t, rpm*doppler, load, detail, voice, rng)
        body = engine.mean(axis=1)
        diff = (engine[:,0]-engine[:,1])*.5
        # Wind and intake sit wide. The low exhaust mass follows the car across the centre.
        motor = stereo(body, pan)+stereo(diff*.43, -.62)-stereo(diff*.43,.62)
        motor *= gain*(.36-distance*.21)*proximity[:,None]
        output += motor
        decay = .65 if fx=="drift" else 1.
        output += stereo(acceleration_pop(t, shifts, rng, .104*decay)*proximity, pan)
        if fx in ("boost","launch"):
            if fx=="boost":
                sweep = np.clip(t/.33,0.,1.)*smoothstep((duration+.13-t)/.53)
            else:
                sweep = smoothstep((t-.12)/.32)*smoothstep((duration-t)/.31)*.61
                ignition = sound_noise(rng,len(t),160,2200)*np.exp(-((t-.13)/.076)**2)
                output += stereo(.043*ignition,.22)
            spool = .55*np.sin(crank*12.4) + .34*np.sin(crank*8.25)
            turbine = sound_noise(rng, len(t), 880, 3880)*.75 + .25*spool
            output += stereo(.11*turbine*sweep, -.28)
        if fx=="tunnel":
            output = echo(output, ((.041,.33,True),(.094,.20,True),(.153,.20,False),(.236,.089,True)), 1980.)
        elif passing:
            output = echo(output, ((.110,.13,True),(.233,.08,False),(.350,.07,True)), 1475.)
        else:
            output = echo(output, ((.028,.09,True),(.066,.083,True)), 2250.)
        if fx=="tail":
            fadeout *= np.exp(-np.maximum(0.,t-duration*.21)*1.35)
    return lo, output*(attack*fadeout)[:,None]


def write_pcm24(path, audio):
    integer = np.ascontiguousarray(np.rint(np.clip(audio, -1., 1.)*8388607),dtype="<i4")
    payload = integer.view(np.uint8).reshape(-1,4)[:,:3].tobytes()
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(3)
        wav.setframerate(RATE)
        wav.writeframes(payload)


def render(shots):
    mix = np.zeros((DURATION*RATE,2), dtype=np.float64)
    random = np.random.default_rng(132773)
    for i, row in enumerate(shots):
        start, sound = render_shot(row, i, random)
        mix[start:start+len(sound)] += sound
    # Remove DC and leave headroom for the score. Broad saturation masks isolated
    # clicks while preserving the differences between close and wide camera angles.
    mix = signal.sosfilt(signal.butter(2, 38, "highpass", fs=RATE, output="sos"), mix.T).T
    mix = .77*np.tanh(mix*1.34)
    mix[-RATE//4:] *= np.linspace(1,0,RATE//4)[:,None]
    if not np.isfinite(mix).all():
        raise ValueError("Vehicle stem contains non-finite samples")
    return mix


if __name__=="__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("shots", type=Path, nargs="?", default=Path("output/trailer/shots.json"))
    args.add_argument("output", type=Path, nargs="?", default=Path("output/trailer/motor.wav"))
    args = args.parse_args()
    timeline = json.loads(args.shots.read_text(encoding="utf-8-sig"))
    for shot in timeline:
        file = args.shots.parent / 'raw' / (shot.get('id','')+'.json')
        if file.exists() and shot.get("env") != "free":
            data = np.asarray(json.loads(file.read_text()),dtype=float)
            assert data.shape == (round(60*(shot["end"]-shot["start"])),6)
            shot['telemetry'] = data
    track = render(timeline)
    write_pcm24(args.output, track)
    peak = float(np.max(np.abs(track)))
    rms = float(np.sqrt(np.mean(track**2)))
    db = lambda value: round(20*np.log10(max(1e-12,value)), 2)
    print(json.dumps(dict(shots=len(timeline), duration=len(track)/RATE, stereo=True, rate=RATE,
                          peak_dbfs=db(peak), rms_dbfs=db(rms), file=str(args.output))))

