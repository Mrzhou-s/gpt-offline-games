"""Two additional original arrangements. Uses the same VSCO 2 CE samples as score.py."""
from score import Score, HERE, json

# Claude's D major 6/8 over a descending line, borrowed iv to F, return via A7.
LETTER = [
    [[38,50,57,62,66],"69/2 74/6 73/2 71/2","p"],
    [[37,52,57,61,64],"69/2 73/6 71/2 69/2","p"],
    [[47,54,57,62,66],"66/2 71/6 69/2 66/2","p"],
    [[45,52,57,61,64],"61/2 64/2 69/4 73/4","p"],
    [[38,50,57,62,66],"69/2 74/4 78/2 76/2 74/2","f"],
    [[42,49,57,61,64],"73/4 74/1 73/1 69/2 66/2 64/2","f"],
    [[43,50,59,62,66],"71/2 74/2 79/4 78/2 76/2","f"],
    [[45,52,57,62,64],"76/6 74/2 73/2 71/2","p"],
    [[47,54,59,62,66],"./2 71/2 74/4 73/2 71/2","p"],
    [[45,54,61,66,69],"69/2 73/4 76/2 78/4","p"],
    [[40,52,59,62,67],"76/3 74/1 71/4 74/2 71/2","v"],
    [[43,50,59,62,67],"67/2 71/2 74/4 79/4","v"],
    [[43,50,58,62,67],"79/5 77/1 74/2 70/4","v"],
    [[46,53,58,62,65],"65/2 70/6 74/2 72/2","v"],
    [[48,52,58,64,67],"72/2 76/3 77/1 79/4 76/2","v"],
    [[48,53,58,65,67],"77/6 79/2 81/4","f"],
    [[41,53,60,65,69],"72/2 77/4 84/6","t"],
    [[40,55,60,64,67],"81/3 79/1 76/4 79/2 84/2","t"],
    [[38,53,57,62,65],"86/6 84/2 81/2 77/2","t"],
    [[46,53,58,65,70],"82/6 86/2 84/2 82/2","t"],
    [[43,53,58,62,67],"79/2 82/4 81/2 79/2 77/2","v"],
    [[46,53,57,62,65],"74/4 77/2 81/4 77/2","v"],
    [[45,52,55,61,64],"81/2 79/1 81/1 76/4 73/4","f"],
    [[45,52,57,62,64],"74/3 76/1 74/4 73/4","p"],
    [[38,50,57,62,66],"69/2 74/4 76/1 74/1 73/2 71/2","p"],
    [[37,52,57,61,64],"69/2 73/6 76/2 73/2","p"],
    [[47,54,57,62,66],"71/2 74/6 78/2 76/2","f"],
    [[43,50,59,62,66],"79/3 78/1 74/4 71/2 74/2","v"],
    [[40,52,59,62,67],"76/6 74/2 71/2 67/2","v"],
    [[45,52,55,61,64],"73/2 76/2 81/4 79/2 76/2","f"],
    [[43,50,55,58,62],"70/6 69/2 67/2 66/2","p"],
    [[38,50,57,62,66],"69/2 74/10","p"]
]


def crossing():
    s = Score('letter','渡口来信',104,len(LETTER),3)
    for i,(c,phrase,part) in enumerate(LETTER):
        s.bar = i
        bloom = 16<=i<23
        voice = {'p':'piano','v':'vn','f':'fl','t':'vn'}[part]
        # Close piano opens and closes this letter; the hall grows to its full size in F.
        vol = (.73 if i<4 else .91 if i<10 else .99 if i<16 else 1.11 if bloom
               else .93 if i<29 else .79)
        partner = ('fl',0) if part=='t' else ('piano',0) if part=='v' else ('harp',0)
        s.melody(voice,phrase,vol, double=partner, double_gain=.53 if part=='t' else .31)
        if i==31:
            s.chord('piano',c,0,4.27,.42,.046)
            s.chord('harp',[50,57,62,66,69,74,78,81],.48,3.3,.24,.098)
            s.play('glock',86,.53,4,.087)
            continue
        if i in (15,23,30):
            s.chord('harp',c,.01,1.84,.36,.056)
            s.play('piano',c[1],1.50,1.3,.27,2)
            s.play('vc',c[0]+12,0,2.79,.28)
            if i==15:s.beat_hit('swell',.54,.23,span=3.8)
            continue
        # The rocking of the boat, shifting from a spare left hand to harp.
        arpeggio=([0,2,3,1,2,4],[0,1,4,3,2,1],[0,1,2,3,4,2],[0,2,1,3,2,4])[i%4]
        for j,k in enumerate(arpeggio):
            if (i<4 or i>=28) and j in (2,5):continue
            if i in (3,7,11,19,27) and j==5:continue
            s.play('piano' if i<4 or i>=24 else 'harp',c[k],j*.5,1.56,vol*(.43 if not j%3 else .26),2 if j%3==0 else 1)
        if i>=4:
            s.play('vc',c[0]+12,0,2.87,vol*.33)
            s.play('cl',c[3],.02,2.65,vol*.155,pan=-.58)
        if 6<=i<24:
            s.play('bass',c[0],0,2.67,.32*vol)
            s.beat_hit('brush',0,.092,span=2.91)
            s.play('pizz',c[2]+12,1.5,.75,.29,2)
            if i%2==0:s.play('pizz',c[3]+12,2.5,.40,.21,1)
        if i in (6,14,16,18,20,26,28):
            s.play('glock',c[4]+19 if c[4]<65 else c[4]+12,1.5,2,.083,1)
        if bloom:
            s.play('horn',c[2],0,2.82,.30)
            s.chord('piano',c[1:4],1.5,1.36,.27,.012)
            s.beat_hit('deep',0,.34,2)
            s.beat_hit('sh',1.5,.107,2)
            if i==16:s.beat_hit('crash',0,.138,span=4.61)
            for t,k in [(.75,2),(1,3),(2.25,4),(2.5,3)]:
                s.play('spic',c[k]+12,t,.27,.17,1)
    return s.end('128k')


def bonfire():
    # A port festival in 5/4: two rowing strokes answer a three-stroke call.
    # The second strain reverses the accent and the reply becomes the melody.
    lines=[
      '62/3 69/1 69/4 ./2 72/2 74/4 69/4', '70/4 69/2 65/2 67/4 62/6 ./2',
      '62/3 69/1 69/3 72/1 74/4 77/2 76/2 74/4','76/6 72/2 69/4 67/2 64/2 60/4',
      '62/2 65/2 69/3 72/1 74/6 69/2 72/4','70/4 74/4 79/4 77/3 76/1 74/2 70/2',
      '69/3 70/1 72/2 74/2 76/4 74/2 72/2 69/4','73/6 69/2 64/4 69/2 73/2 76/4',
      '74/4 81/3 79/1 77/2 76/2 74/6 72/2','73/2 76/2 81/4 79/2 77/2 76/4 73/4',
      '74/3 76/1 77/2 81/2 82/4 81/2 77/2 74/4','72/6 69/2 65/4 69/3 72/1 77/4',
      '79/8 77/2 76/2 74/3 70/1 67/4','69/4 72/4 77/3 76/1 74/2 72/2 69/4',
      '70/3 72/1 74/3 76/1 77/2 79/2 81/6 77/2','76/8 73/4 69/4 ./4',
      './2 62/2 67/4 70/8 69/2 67/2','65/8 64/2 62/2 60/4 62/4',
      './2 65/2 70/4 74/6 72/2 70/2 69/2','67/6 64/2 60/4 67/4 72/4',
      '74/4 69/3 65/1 62/8 64/2 65/2','67/4 70/4 74/4 79/4 77/2 74/2',
      '76/4 79/2 76/2 73/4 69/4 64/2 61/2','57/8 ./2 69/2 73/2 76/2 79/2 81/2',
      '74/3 81/1 81/4 ./2 84/2 86/4 81/4','82/4 81/2 77/2 79/4 74/4 76/2 77/2',
      '74/3 81/1 81/3 84/1 86/4 89/2 88/2 86/4','84/6 79/2 76/4 72/4 76/2 79/2',
      '81/4 77/4 74/2 72/2 69/4 74/4','79/4 82/3 79/1 77/4 74/2 70/2 67/4',
      '69/3 73/1 76/2 79/2 81/4 79/2 76/2 73/4','74/4 69/4 62/12'
    ]
    harmony={
      'd':[38,45,50,53,57,62],'g':[43,50,55,58,62,65],'a':[45,52,55,61,64,69],
      'b':[34,41,50,53,58,62],'c':[36,43,52,55,60,64],'f':[41,48,53,57,60,65],
      'r':[38,45,50,54,57,62]
    }
    score=Score('wakefire','逆潮火祭',139,len(lines),5)
    changes='dbdc dgaa dabf gfba gdbc dgaa dbdc dgar'.replace(' ','')
    for i,melody in enumerate(lines):
        score.bar=i
        c=harmony[changes[i]]
        quiet=16<=i<20
        driver=not quiet and i>=4
        high=i>=24
        # Flute, clarinet and a high string countervoice give each strain a different timbre.
        voice='cl' if quiet else 'fl' if i<8 or 20<=i<24 else 'vn'
        dynamics=.67 if quiet else .82 if i<4 else 1.05 if high else .96
        score.melody(voice,melody,.93*dynamics,double=('fl',0) if high else ('piano',0),double_gain=.48 if high else .36)
        if i==31:
            for t,b in [(0,.58),(1,.47),(2,.81)]:
                score.chord('piano',c,t,.69 if t<2 else 4,.51,.011)
                score.beat_hit('deep',t,b,2)
                score.play('horn',62,t,.64 if t<2 else 3.8,.41)
            score.beat_hit('crash',2,.29,span=4.8)
            score.chord('harp',c+[66,69,74,81],2,3.35,.25,.10)
            continue
        accent=2 if 8<=i<24 else 3
        for t in (0,accent):
            score.play('bass',c[0],t,(accent if not t else 5-accent)-.12,.39*dynamics,2)
            score.play('piano',c[1],t,1.35,.46*dynamics)
            if not quiet:score.beat_hit('deep',t,.51*dynamics if t==0 else .37*dynamics,2)
            if driver:score.play('horn',c[2],t,1.24,.27*dynamics,pan=-.55)
        if i in (15,23):
            score.beat_hit('roll',2.5,.23,1,span=2.68)
            score.beat_hit('swell',3.2,.205,span=2.9)
            continue
        for j,k in enumerate([1,3,2,4,3,5,4,3,5,4] if i%2 else [2,4,3,5,4,2,3,5,4,3]):
            t=j*.5
            if quiet:
                score.play('harp',c[k],t,1.44,.21,1)
                continue
            on=t in (0,accent)
            if j%2 or on:score.play('pizz' if i<4 else 'spic',c[k]+12,t,.31,(.34 if on else .208)*dynamics,2 if on else 1)
            if j%2==0 or j==9:score.play('vcshort',c[k]-12,t,.36,.248,1)
            if driver and j%2:score.beat_hit('sh',t,.107,1,span=.46)
        if driver:
            for t in [accent-.5,4]:
                score.beat_hit('snare2',t,.22*dynamics,2,span=.78)
            if i%4==3:
                for t in (4.5,4.75):score.beat_hit('snare',t,.166,1,span=.44)
            if i in (4,8,20,24):score.beat_hit('crash',0,.15,span=4.3)
            if high:
                score.play('vn',c[4]+12,0,4.73,.167,pan=.62)
                score.beat_hit('tamb',accent,.158,2,span=1.1)
                for t,k in ((.75,4),(1,5),(3.75,4),(4.0,3)):
                    score.play('harp',c[k]+12,t,1.3,.24,1)
        else:
            score.beat_hit('wood',accent,.125,1)
    return score.end('128k')


if __name__ == '__main__':
    songs=[crossing(),bonfire()]
    with (HERE/'encore.js').open('w',encoding='utf8') as fout:
        fout.write('// Generated by encore.py. Same timebase as score.js.\n')
        for song in songs:
            events=song.pop('events')
            fout.write('setlist.push('+json.dumps(song,ensure_ascii=False)[:-1]+', "events":[\n')
            for row in range(0,len(events),8):
                fout.write('  '+','.join(json.dumps(e) for e in events[row:row+8])+',\n')
            fout.write(']});\n')
