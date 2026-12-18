"""Two wind chimes. A through-composed 58-bar trailer cue.
Time is counted in bars of four at 120 BPM. B minor turns into D major.
"""
import os
import sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile
from bank import HERE, WORK, RATE, unpack

os.environ["VSCO_BANK"] = str(unpack())
sys.path.insert(0, str(HERE.parents[1] / "src/tides"))
from score import Score

# Bass, fifth, inner strings, upper strings and the high singing colour.
VOICING = {
    "b": (35, 42, 50, 54, 59, 66),
    "g": (31, 38, 47, 55, 62, 71),
    "d": (38, 45, 50, 57, 62, 66),
    "a": (33, 40, 49, 57, 61, 69),
    "s": (33, 40, 50, 57, 62, 69),
    "e": (40, 47, 52, 55, 59, 67),
    "f": (30, 37, 45, 54, 61, 69),
    "F": (30, 37, 46, 54, 61, 70),
    "G": (35, 43, 50, 55, 59, 67),
    "D": (30, 38, 45, 54, 62, 69),
}
# Phrase boundaries line up with the shore, the gate, the dive and the bell.
HARMONY = (
    "bgbf"       # 00 - 08    lantern and the first answer
    "gdse"       # 08 - 16    letters from the two banks
    "gs"         # 16 - 20    setting sail
    "dagbgeas"   # 20 - 36    open water, lure, clockwork
    "bgdasgba"   # 36 - 52    the channel, mirror and submerged ruins
    "bfge"       # 52 - 60    hold the breath
    "gsdbga"     # 60 - 72    bells and the playable refrain
    "begF"       # 72 - 80    racing through the storm
    "bbb"        # 80 - 86    the water goes still
    "dgbaGgsa"   # 86 - 102   mother and calf
    "dGgs"       # 102 - 110  homecoming
    "dge"        # 110 - 116  paper birds
)
assert len(HARMONY) == 58
SECONDS = len(HARMONY)*2
main = Score("strings", "两串风铃", 120, len(HARMONY))
lead = Score("reeds", "渡口的回信", 120, len(HARMONY))
drums = Score("drums", "破浪", 120, len(HARMONY))
lead.rng.seed(274)
drums.rng.seed(113)

# Written in sixteenths. Short cells pass between the two banks in the
# first half and are sung in longer values by the whole orchestra at the end.
LINES = {
    0: "./4 71/4 78/6 76/2", 1: "74/7 ./1 71/5 ./3",
    2: "./8 66/2 69/2 71/4", 3: "73/6 69/3 ./7",
    4: "71/6 74/2 76/4 78/4", 5: "69/6 ./2 66/4 69/4",
    6: "71/4 69/4 64/6 ./2", 7: "67/6 71/2 76/4 74/4",
    8: "71/3 74/1 79/4 78/4 74/4", 9: "76/6 74/2 73/4 69/2 71/2",
    10:"74/6 78/2 81/4 78/2 76/2", 11:"73/4 76/4 69/4 71/2 73/2",
    12:"74/6 71/2 79/4 78/2 76/2", 13:"78/4 74/4 71/6 69/2",
    14:"67/2 71/2 74/4 79/3 78/1 76/4", 15:"76/6 74/2 71/4 ./4",
    16:"69/2 73/2 76/3 78/1 81/4 76/4", 17:"74/4 76/4 ./6 69/2",
    18:"71/6 74/2 78/6 76/2", 19:"74/4 71/4 67/4 71/4",
    20:"69/3 74/1 78/4 81/6 78/2", 21:"76/4 73/4 69/6 73/2",
    22:"74/4 76/4 81/4 74/4", 23:"79/6 78/2 74/4 71/4",
    24:"71/4 66/3 69/1 71/4 74/4", 25:"73/8 ./8",
    26:"./8 71/6 78/2", 27:"73/6 ./10", 28:"./4 74/4 71/6 ./2",
    29:"64/6 67/2 71/4 74/4",
    30:"79/7 78/1 74/4 71/4", 31:"69/4 74/2 76/2 81/4 ./4",
    # Identical notes to the D major refrain of 风从橘海来, bars 17-18.
    32:"78/6 74/2 81/4 78/2 76/2", 33:"74/3 76/1 78/2 81/2 83/6 81/2",
    34:"79/4 78/2 76/2 74/3 76/1 78/2 74/2", 35:"76/6 73/2 69/4 69/2 73/2",
    36:"71/3 78/1 83/4 81/3 78/1 74/4", 37:"76/4 71/2 74/2 79/4 78/4",
    38:"79/4 83/4 81/4 79/2 78/2", 39:"78/3 73/1 70/4 73/3 78/1 82/4",
    41:"./8 71/4 78/4", 42:"76/6 74/2 ./8",
    43:"74/8 81/6 78/2", 44:"79/6 78/2 74/4 71/4",
    45:"71/6 74/2 78/4 83/4", 46:"81/8 76/4 73/4",
    47:"74/6 71/2 79/4 83/4", 48:"86/6 83/2 81/2 79/2 78/4",
    49:"76/4 74/4 69/4 74/2 76/2", 50:"73/6 69/2 76/6 73/2",
    51:"74/10 81/4 78/2", 52:"79/6 74/2 71/6 ./2",
    53:"67/4 71/4 74/6 71/2", 54:"69/6 74/2 76/6 ./2",
    55:"74/6 69/2 66/4 ./4", 56:"./2 67/6 71/4 74/4",
    57:"74/12 ./4"
}


def bow(chord, level, broad=False):
    root, fifth, third, middle, top, air = chord
    main.play("bass", root, 0, 3.86, level*.54)
    main.play("vc", third, .04, 3.81, level*.32, pan=.29)
    main.play("vn", middle, .07, 3.8, level*.21, pan=-.52)
    main.play("vn", top, .02, 3.89, level*.24, pan=.49)
    if broad:
        main.play("vc", fifth, .01, 3.89, level*.36, pan=-.18)
        main.play("vn", air, .11, 3.65, level*.22, pan=-.76)
        main.play("horn", third, .03, 3.67, level*.31, pan=-.45)
        main.play("horn", middle, .11, 3.47, level*.26, pan=.33)


def pulse(chord, level, urgent):
    for n, idx in enumerate((0,1,1,2,1,2,3,2)):
        accent=(1,.37,.48,.79,.57,.36,.83,.46)[n]
        main.play("vcshort",chord[idx],n*.5,.39,level*.72*accent)
        main.play("spic",chord[idx+2],n*.5,.32,level*.53*accent,pan=-.36)
        if urgent:
            main.play("spic",chord[(idx+1)%4+2],n*.5+.25,.24,level*.206,pan=.49)
    if urgent:
        for j in (0,1.5,3):
            main.chord("horn",chord[1:4],j,.79,level*.34,.014)


def beat(level, fill=False):
    for t,gain in [(0,.9),(1.5,.36),(2.75,.48),(3,.44)]:
        drums.beat_hit("deep",t,level*gain)
    for j in range(8):
        drums.beat_hit("sh",j*.5,level*(.15 if j%2 else .095),span=.34)
    for t in (1,3):
        drums.beat_hit("snare",t,.32*level,.0,.7)
    if fill:
        for j in range(6):
            drums.beat_hit("snare2",2.5+.25*j,level*(.14+j*.043),span=.41)


def write():
    for i, label in enumerate(HARMONY):
        main.bar=lead.bar=drums.bar=i
        chord=VOICING[label]
        if i==40:
            continue
        if i==57:
            chord=VOICING["d"]
        if i in range(4) or i in (26,27,28,41,42):
            level=.48 if i<4 else .57
            lead.melody("piano", LINES[i],level,double=("glock",12),double_gain=.112)
            if i not in (41,42):
                main.chord("harp",chord[1:4],0,3,.22,.157)
                main.play("vc",chord[1],.1,3.89,.214)
                main.play("vn",chord[4],1.22,2.7,.111)
        elif i<10 or i in (29,30,31):
            level=.45+.1*(i-4) if i<10 else .52+.16*(i-29)
            bow(chord,level*.82)
            lead.melody("cl" if i<6 or i==29 else "fl",LINES[i],.58*level,
                        double=("piano",0),double_gain=.6)
            for j,k in enumerate((1,2,3,4,5,4,3,2)):
                main.play("harp",chord[k],.5*j,1.76,.325*level)
            if i>=8:
                pulse(chord,level*.6,False)
        elif 10<=i<18:
            bow(chord,.63)
            lead.melody("fl" if i in (12,13,16,17) else "vn",LINES[i],.67,
                        double=("piano",0),double_gain=.6)
            for j,k in enumerate((1,3,2,4,3,5,4,3)):
                main.play("harp",chord[k],j*.5,1.31,.27)
            pulse(chord,.68,False)
            beat(.51,i in (13,17))
        elif i in (32,33):
            # Recreate the exact rhythm track, including the answering voices.
            # The original 119 BPM master is conformed to the 120 BPM edit.
            pass
        elif i in (51,52,53,54,55,56,57):
            level=(1.17,.91,.72,.59,.37,.29,.24)[i-51]
            if i<55:
                bow(chord,level,i<=52)
            lead.melody("vn" if i<53 else "piano",LINES[i],min(.75,level+.18),
                        double=("harp",0),double_gain=.55)
            main.chord("piano",chord[1:5],0,3.86,.38*level,.054)
            if i in (51,57):
                main.chord("harp",chord[2:],.01,3.6,.32,.103)
                lead.play("glock",86,.35,3.38,.097)
        else:
            final=43<=i<=50
            surge=34<=i<=39
            level=1.24 if final else 1.03 if surge else .86
            if i in (24,25):
                level*=.78 if i==24 else .54
            bow(chord,level,True)
            pulse(chord,level,surge or i in (19,21,47,48))
            lead.melody("vn",LINES[i],level*.71,double=("fl",0),double_gain=.5)
            lead.melody("horn",LINES[i],level*.49,shift=-12)
            if final:
                lead.melody("vc",LINES[i],level*.36,shift=-12)
                lead.melody("vn",LINES[i],level*.24,shift=12)
            for j,k in enumerate((2,3,4,5,4,3,2,4)):
                main.play("piano",chord[k],.5*j,1.37,level*.24)
            if i!=25:
                beat(level*.78,i in (21,23,35,37,39,46,50))
        if i in (8,9,17,25,31,39,42,50):
            drums.beat_hit("roll",.02,.24 if i!=42 else .105,span=3.91)
        if i in (10,18,22,34,36,43,47,51):
            drums.beat_hit("crash",0,.198 if i!=43 else .265,span=3.8)
            drums.beat_hit("deep",.04,.39,span=2.4)
        if i in (10,12,18,20,43,45,47,49):
            lead.play("glock",chord[4]+24,.018,1.91,.093)
    # Lay down the two bars played on screen, directly from the game asset.
    import subprocess
    from bank import FF
    start=.13+64*60/119
    # Trim in *source* time. An output seek after atempo would move this
    # passage ahead of the hit line by more than a quarter of a second.
    pre_roll=.1
    speed=120/119
    pickup=f"atrim=start={start-pre_roll}:duration=4.32,asetpts=PTS-STARTPTS,atempo={speed}"
    data=subprocess.check_output([FF,"-v","error","-i",HERE.parents[1]/"src/tides/assets/sails.mp3",
                                  "-t","4.25","-af",pickup,
                                  "-ar",str(RATE),"-ac","2","-f","f32le","pipe:1"])
    passage=np.frombuffer(data,"<f4").reshape(-1,2).copy()
    n=round(RATE*.112)
    passage[:n]*=np.linspace(0,1,n)[:,None]
    passage[-n:]*=np.linspace(1,0,n)[:,None]
    # Centre the WSOLA lag measured across the sixteen half-beats.
    latency=.010
    off=round((64+.13-pre_roll/speed-latency)*RATE)
    main.music[off:off+len(passage)]+=passage*1.22

    start=round(.13*RATE)
    stop=start+SECONDS*RATE
    mix=main.music[start:stop]+lead.music[start:stop]*1.06+drums.music[start:stop]*.91
    # The winds and strings use separate seating. Return a pair of diffuse,
    # decorrelated reflections, with the direct sound centred between them.
    rng=np.random.default_rng(6879)
    for ear in range(2):
        x=np.arange(int(3.4*RATE))/RATE
        ir=rng.standard_normal(len(x))*np.exp(-x/.48)
        ir[:round(.031*RATE)]=0
        ir=signal.sosfilt(signal.butter(2,[190,7300],btype="band",fs=RATE,output="sos"),ir)
        ir/=np.linalg.norm(ir)
        ir[round(RATE*(.059+.012*ear))]+=.36
        ir[round(RATE*(.091-.016*ear))]+=.21
        send=main.music[start:stop].mean(axis=1)*.25+lead.music[start:stop].mean(axis=1)*.37
        send+=drums.music[start:stop].mean(axis=1)*.127
        mix[:,ear]+=signal.oaconvolve(send,ir.astype("f"))[:len(mix)]
    wavfile.write(WORK/"score.wav",RATE,mix.astype("f"))
    print("Orchestra",len(mix)/RATE,"seconds, peak",round(float(np.abs(mix).max()),3))


if __name__=="__main__":
    write()
