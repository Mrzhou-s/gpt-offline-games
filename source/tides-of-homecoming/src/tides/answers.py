"""Five short answers to the main themes. All sources from the existing VSCO CE bank."""
from score import Score, RATE

# Name, tempo, meter, left-hand voice, right-hand voice.
# Each line gives the open voicing from the bass up and a lead in 16ths.
replies = [
    ('挑灯', 104, 3, 'harp', 'fl', [
        ([40,47,55,59,64], '71/2 76/6 79/2 78/2'),
        ([36,43,52,59,64], '76/4 71/2 67/2 64/4'),
        ([43,50,55,59,62], './2 67/2 71/2 74/4 79/2'),
        ([38,45,54,57,62], '78/6 74/4 69/2'),
        ([45,52,55,60,64], '72/3 71/1 69/2 76/4 79/2'),
        ([47,54,57,63,66], '78/3 76/1 75/2 78/4 71/2'),
        ([40,47,55,59,62], '76/4 79/2 83/4 78/2'),
        ([40,47,55,59,64], '76/12')
    ]),
    ('分鱼', 123, 4, 'cl', 'piano', [
        ([38,45,54,57,62], '69/3 71/1 74/4 78/2 81/4 78/2'),
        ([47,54,57,62,66], '76/3 74/1 71/3 69/1 71/6 ./2'),
        ([43,50,55,59,62], '79/2 78/2 76/2 74/2 71/4 74/4'),
        ([45,52,55,61,64], '73/6 76/2 81/4 79/2 76/2'),
        ([42,49,57,62,66], '78/3 76/1 74/2 69/2 66/4 69/4'),
        ([43,50,55,59,64], '71/3 74/1 76/3 78/1 79/4 83/4'),
        ([45,52,55,61,64], '81/4 76/4 73/2 69/2 73/3 76/1'),
        ([38,45,54,57,62], '74/4 69/4 74/8')
    ]),
    ('床下的海', 116, 4, 'horn', 'vn', [
        ([36,43,51,55,60], '60/3 67/1 72/8 70/4'),
        ([32,39,48,51,55], '68/4 67/4 63/8'),
        ([39,46,51,55,62], '75/2 77/2 79/4 82/6 79/2'),
        ([34,41,50,53,58], '77/6 74/2 70/8'),
        ([41,48,56,60,63], '68/4 72/4 77/4 75/4'),
        ([43,50,53,59,62], '74/4 71/4 67/6 71/2'),
        ([32,39,48,51,55], '72/4 75/2 79/2 80/6 79/2'),
        ([36,43,52,55,60], '76/4 72/12')
    ]),
    ('晾信', 99, 3, 'piano', 'cl', [
        ([38,50,57,62,66], '69/2 74/6 73/2 71/2'),
        ([37,52,57,61,64], '69/3 64/1 61/2 64/6'),
        ([47,54,57,62,66], '66/2 71/4 74/2 78/4'),
        ([42,49,57,61,66], '76/2 73/2 69/6 66/2'),
        ([43,50,55,59,62], '67/3 69/1 71/2 74/6'),
        ([43,50,55,58,62], '70/3 72/1 74/2 77/4 76/2'),
        ([45,52,55,61,64], '73/2 76/4 81/2 76/2 73/2'),
        ([38,50,57,62,66], '74/12')
    ]),
    ('过涡门', 142, 5, 'spic', 'fl', [
        ([38,45,53,57,62], '62/3 69/1 69/4 ./2 72/2 74/4 77/4'),
        ([34,41,50,53,58], '77/3 74/1 70/2 69/2 65/4 62/4 65/4'),
        ([43,50,55,58,62], '67/2 70/2 74/3 77/1 79/4 82/6 79/2'),
        ([36,43,52,55,60], '76/3 74/1 72/2 76/2 79/4 76/4 72/4'),
        ([45,52,55,61,64], '73/2 76/2 79/4 81/3 79/1 76/4 73/4'),
        ([38,45,54,57,62], '74/4 69/4 74/12')
    ])
]

def render(index, reply):
    title, tempo, meter, first, second, bars = reply
    song = Score('answer'+str(index), title, tempo, len(bars), meter)
    for i,(chord, lead) in enumerate(bars):
        song.bar = i
        last = i == len(bars)-1
        # Short call and reply, then harmonics converge towards the center.
        person = first if (i//2)%2 == 0 and i<4 or i==4 else second
        song.melody(person, lead, .66 if person in ('piano','harp','spic') else .46,
                    double=('glock',12) if i==0 or last else ('piano',-12),
                    double_gain=.16 if i==0 or last else .22)
        song.play('vc' if index in (0,2,3) or last else 'vcshort', chord[0], 0, meter-.3, .39)
        if not last:
            for j in range(0,meter*2):
                seq=[1,2,3,4,3,2,1,3,4,2]
                song.play('piano' if index==0 else 'harp',chord[seq[j]],j*.5,.91,.232-.037*(j%3),pan=.29)
            if index in (1,4):
                for j in ([0,1.5,3,4.5] if index==4 else [0,1.5,2.5,3]):
                    song.beat_hit('brush' if j%1 else 'deep',j,.205 if j%1 else .31,span=.6)
                song.chord('pizz',chord[1:4],1,.41,.19)
                song.chord('pizz',chord[2:5],3,.41,.18)
            if i>=4:
                song.play('vn',chord[2]+12,0,meter-.19,.168,pan=-.32)
        else:
            song.chord('harp',chord+[chord[-1]+7,chord[-1]+12],0,meter,.29,.067)
            song.chord('piano',chord[1:4],0,meter,.23,.031)
    song.music=song.music[:round(RATE*(len(bars)*song.beat*meter+1.76))]
    song.end('112k')

if __name__ == '__main__':
    for index,reply in enumerate(replies):
        render(index,reply)
