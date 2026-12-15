"""Render layered, backlit branch studies for the racing views. No external assets."""
from pathlib import Path
from math import pi, sin, cos, sqrt, exp
import random
import numpy as np
from PIL import Image, ImageDraw, ImageColor, ImageFilter
OUT = Path(__file__).resolve().parents[1] / 'art'
S = 768
PALETTES = [
 ['071f2a','10372e','18533b','36763a','72a148','adc851','e2ec92'],
 ['092532','113e3a','1c573e','44763e','739740','b2bc53','efdb77'],
 ['260f25','4e142a','872423','c73520','e9571a','ff8727','ffc551'],
 ['36162a','6f1d2b','a52b22','d74c19','f48019','ffb833','ffe788']]
def render(species,kind):
    random.seed(11111+species*31+kind*9)
    u=random.uniform
    pal=np.array([ImageColor.getrgb('#'+v) for v in PALETTES[species]])
    buf=Image.new('RGBA',(S*2,S*2))
    pen=ImageDraw.Draw(buf)
    def pt(x,y):return (int(x*S*2),int(y*S*2))
    def branch(a,b,r,tone):
        x,y=a;X,Y=b
        pen.line([pt(x,y),pt(X,Y)],tone,int(max(1,r*S*2)))
        pen.line([pt(x+r*.36,y),pt(X+r*.36,Y)],'#886444',int(max(1,r*S*.36)))
    def color(k):
        k=max(0,min(k,5.99))
        i=int(k); c=pal[i]+(pal[i+1]-pal[i])*(k-i)
        return tuple(map(int,c))
    def leaf(x,y,r,a,k):
        dx,dy=r*cos(a),r*sin(a)
        w=u(.24,.65)
        pen.polygon([pt(x-dx,y-dy),pt(x+dy*w,y-dx*w),pt(x+dx,y+dy),pt(x-dy*w,y+dx*w)],color(k))
    # Primary limbs. Vary the natural habit: parasol, ragged ovoid, fan and shrub.
    pine=kind==0 and species<2
    trunk=(.5,.975)
    leader=(u(.44,.53),.72 if pine else .69)
    fork=(u(.42,.57),.51)
    for p,q,w in [(trunk,leader,.037),(leader,fork,.023)]:
        branch(p,q,w,'#34282a')
    clusters=[]
    for j in range(25 if kind!=3 else 20):
        a=j*2.39996
        r=sqrt((j+2)/27)*u(.85,1.04)
        x=.5+cos(a)*r*.401
        y=.42+sin(a)*r*.356
        if pine:y=.29+sin(a)*r*.19+.129*abs(cos(a))*r
        if kind==1:x=.5+(x-.5)*(.56+y*.53)
        if kind==2:y+=.113*sin(x*9.5+1.4)*r
        if kind==3:y+=.122
        end=(x,max(.15,min(.783,y)))
        start=leader if j%3 else fork
        for i in range(1,5):
            t=i*.25
            q=(start[0]+(end[0]-start[0])/(5-i)+u(-.013,.013),start[1]+(end[1]-start[1])/(5-i)+u(-.019,.019))
            branch(start,q,.002+(1-t)*.013,'#37262a' if j%2 else '#503631')
            start=q
        rad=u(.077,.148)
        for i in range(13):
            a=u(0,pi*2);l=u(.11,1.)*rad
            X=x+l*cos(a);Y=end[1]+l*sin(a)*(.54 if pine else .89)
            branch(start,(X,Y),u(.001,.004),'#412d28')
            clusters.append((X,Y,u(.029,.092),u(-.74,.74)+1.4*(X-.4)+2.5*(.47-Y),u(-.07,.07)))
    for x,y,r,bias,layer in sorted(clusters,key=lambda c:-c[1]+c[4]):
        if x<.01 or x>.99:continue
        for j in range(7):
            a=u(0,pi*2);rad=u(.06,.87)*r
            X=x+cos(a)*rad;Y=y+sin(a)*rad*.78
            k=1.77+bias+cos(a)*.39-sin(a)*.68+u(-.65,.71)
            size=u(.32,.74)*r
            for i in range(61):
                b=u(0,pi*2);d=sqrt(u(.01,1))
                dx=cos(b)*d;dy=sin(b)*d
                xx=X+size*dx; yy=Y+size*dy*(.64 if pine else .84)
                if min(xx,yy,1-xx,1-yy)<.019:continue
                tone=k+(dx*.51-dy*1.24)+u(-.94,1.05)
                leaf(xx,yy,u(.003,.013),u(-1.19,1.23),tone)
                if i%3==0:leaf(xx+.003,yy-.004,u(.002,.007),u(-1.7,.51),tone+1.1)
    out=buf.resize((S,S),Image.Resampling.LANCZOS)
    # Falloff varies by leaf height. Temper the unlit underside without losing detail.
    a=np.array(out);alpha=out.getchannel('A')
    yy,xx=np.ogrid[0:1:S*1j,0:1:S*1j]
    sides=np.clip(np.minimum(xx,1-xx)*26,0,1)
    edge=np.asarray(alpha.filter(ImageFilter.GaussianBlur(7)))/255
    a[:,:,:3]=np.clip(a[:,:,:3]*(.88+.14*xx+.14*(1-yy)+.17*(1-edge))[:,:,None],0,255)
    a[:,:,3]=np.minimum(255,a[:,:,3]*1.15*sides)
    return Image.fromarray(a)
if __name__=='__main__':
    for district in range(2):
        atlas=Image.new('RGBA',(4*S,2*S))
        for row in range(2):
            for k in range(4):atlas.paste(render(2*district+row,k),(k*S,row*S))
        atlas.save(OUT/f'grove{district}.webp',quality=88,method=4)
        mini=Image.new('RGB',atlas.size,'#86c3e0')
        mini.paste(atlas,mask=atlas.getchannel('A'))
        mini.thumbnail((1440,720))
        mini.save(OUT.parent/'output'/f'grove{district}.jpg',quality=94)

