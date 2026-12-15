"""Small flowers and sprays for the 3D crowns. RGB is albedo, not baked sunlight."""
from pathlib import Path
from PIL import Image, ImageDraw
import random, math, json, subprocess
from math import sin,cos,pi
root=Path(__file__).resolve().parents[1]
N=512
sheet=Image.new('RGBA',(4*N,2*N))
for tile in range(8):
    rand=random.Random(3637+tile)
    u=rand.uniform
    sakura=tile<4
    img=Image.new('RGBA',(2*N,2*N))
    pen=ImageDraw.Draw(img)
    def point(x,y):return (round(2*x),round(2*y))
    def shade(t):
        return tuple(min(255,max(0,round(v))) for v in t)
    def blob(x,y,r,col):
        pen.ellipse([point(x-r,y-r),point(x+r,y+r)],fill=col)
    def organ(x,y,r,a,fac,c,blossom):
        path=[]
        outline=([(0,0),(.30,-.28),(.69,-.41),(.94,-.32),(1,-.14),(.91,0),
                  (1,.15),(.95,.30),(.70,.39),(.33,.27)] if blossom else
                 [(0,0),(.34,-.31),(.62,-.28),(.73,-.20),(.82,-.13),(1,0),
                  (.84,.13),(.68,.23),(.48,.31),(.27,.26)])
        for m,n in outline:
            path.append(point(x+r*(m*cos(a)-n*sin(a)*fac),y+r*(m*sin(a)+n*cos(a)*fac)))
        pen.polygon(path,fill=c)
    # A bent rachis, with alternating laterals. Leave open wedges between
    # stems so the cel can overlap other branches without closing every gap.
    bend=u(-49,49)
    def spine(t):return (256+bend*t+18*sin(5*t+tile)*t,477-392*t)
    for j in range(14):
        a,b=j/14,(j+1)/14
        pen.line([point(*spine(a)),point(*spine(b))],(81,49,29),max(2,round(11-9*a)))
    stems=[]
    for j in range(11):
        t=(j+.17)/13
        x,y=spine(t)
        side=(-1)**(tile+j)
        length=(1-.53*t)*u(140,215)*(0.77 if j%4==1 else 1)
        end=(x+side*length,y-u(38,116))
        for i in range(1,6):
            f=i/5
            X=x+(end[0]-x)*f
            Y=y+(end[1]-y)*f+u(8,23)*sin(f*pi)
            if i==1:last=(x,y)
            pen.line([point(*last),point(X,Y)],(91,62,34),7-i)
            last=X,Y
            if i<3 and (i+j)%3==0:continue
            dx=u(7,34)*side
            dy=u(7,25)*(-1)**i
            pen.line([point(X,Y),point(X+dx,Y+dy)],(117,73,48),3)
            stems.append((X+dx,Y+dy,math.atan2(dy,dx),u(.71,1.08)))
    stems.append((*spine(1),-pi/2,.96))
    rand.shuffle(stems)
    for x,y,a,t in stems:
        count=rand.randint(4,9) if sakura else rand.randint(6,12)
        for i in range(count):
            b=a+i*2.4+u(-.37,.37)
            l=u(4,36)
            cx=x+cos(b)*l;cy=y+sin(b)*l
            if min(cx,cy,N-cx,N-cy)<32:continue
            size=u(9,20);v=u(.67,1.07)*t
            pen.line([point(x,y),point(cx,cy)],(104,73,39),2)
            if not sakura:
                turn=b+u(-.6,.6)
                c=shade((203*v,233*v,164*v))
                organ(cx,cy,size*1.55,turn,u(.67,1.0),c,False)
                pen.line([point(cx,cy),point(cx+size*cos(turn),cy+size*sin(turn))],
                         shade((231*v,255*v,177*v)),2)
            elif i==0:
                organ(cx,cy,size,b,.56,shade((143*v,106*v,82*v)),False)
            else:
                size*=u(.56,.9)
                scale=u(.6,1.19)
                for j in range(5):
                    maturity=u(.21,1)*v
                    turn=b+j*pi*.4+u(-.07,.07)
                    tip=shade((239+maturity*14,164+maturity*89,181+maturity*65))
                    base=shade((227+maturity*20,96+maturity*62,109+maturity*64))
                    organ(cx,cy,size*u(.88,1.11),turn,scale,tip,True)
                    organ(cx,cy,size*.45,turn,scale*.68,base,True)
                blob(cx,cy,size*.19,shade((183+51*v,82+57*v,86+32*v)))
                for j in range(3):
                    blob(cx+size*.16*cos(j*2.1),cy+size*.16*sin(j*2.1),size*.083,(255,212,128))
    sheet.paste(img.resize((N,N),Image.Resampling.LANCZOS),((tile%4)*N,(tile//4)*N))
sheet.save(root/'art'/'sprays.webp',quality=93,method=6)
preview=Image.new('RGB',sheet.size,'#4288ac')
preview.paste(sheet,mask=sheet.getchannel('A'))
preview.thumbnail((1080,540))
(root/'output').mkdir(exist_ok=True)
preview.save(root/'output'/'sprays.jpg',quality=95)

# Bake two orthogonal views of each actual tree. No runtime readback or
# offscreen rendering is needed. R stores diffuse strength, G pigment,
# B masks wood. The same atlas also casts cutout shadows.
source="""
import {crown,cardBounds} from './src/arbor.js';
const trees=[];
for(let kind=0;kind<3;kind++)for(let variant=0;variant<6;variant++){
 const faces=[];
 // LOD 1 is the bent branch atlas representation, in three consecutive quads.
 // Treat each group as one extent in texture space.
 for(const [p,col,uv,n] of crown(variant,1,kind)){
  for(let i=0;i<p.length/12;i++){
   faces.push([Array.from(p.slice(12*i,12*i+12)),col[i*16+3]?Math.floor(uv[i*8]*4):-1,
               col[i*16+8],n[i*12+7],i%3]);
  }
 }
 trees.push(faces);
}
process.stdout.write(JSON.stringify([cardBounds,trees]));
"""
bounds,trees=json.loads(subprocess.check_output(['node','--input-type=module','-e',source],cwd=root))
left,right,low,high=bounds
S=224
A=S*3
cards=Image.new('RGBA',(S*12,S*3))
# Premultiplied filtering prevents dark halos on the last mip levels.
tiles=[sheet.crop((i%4*N,i//4*N,i%4*N+N,i//4*N+N)).resize((128,128)).convert('RGBa') for i in range(8)]
strips=[[tile.crop((0,round(128*(2-j)/3),128,round(128*(3-j)/3))).resize((128,128), Image.Resampling.BILINEAR)
         for j in range(3)] for tile in tiles]
def bake(faces,kind,axis):
    frame=Image.new('RGBA',(A,A))
    def depth(face):
        return sum(face[0][2-axis::3])
    for p,tile,strength,ny,strip in sorted(faces,key=depth):
        quad=[((p[j+axis]-left)*A/(right-left),(high-p[j+1])*A/(high-low)) for j in range(0,12,3)]
        if tile<0:
            ImageDraw.Draw(frame).polygon(quad,fill=(round(strength*161),71,0,255))
            continue
        x0,y0=map(math.floor,map(min,zip(*quad)))
        x1,y1=map(math.ceil,map(max,zip(*quad)))
        x,y=quad[3]
        a,b=quad[2][0]-x,quad[0][0]-x
        c,d=quad[2][1]-y,quad[0][1]-y
        det=a*d-b*c
        if abs(det)<1:continue
        fac=128/det
        mat=(d*fac,-b*fac,fac*(d*(x0-x)-b*(y0-y)),-c*fac,a*fac,fac*(a*(y0-y)-c*(x0-x)))
        cell=strips[tile+(0 if kind==2 else 4)][strip].transform((x1-x0,y1-y0),Image.Transform.AFFINE,mat,Image.Resampling.BILINEAR).convert('RGBA')
        lum=min(255,round(203*strength*(.89+.12*ny)))
        cell=Image.merge('RGBA',(Image.new('L',cell.size,lum),cell.getchannel('G'),Image.new('L',cell.size,255),cell.getchannel('A')))
        frame.alpha_composite(cell,(x0,y0))
    return frame.resize((S,S),Image.Resampling.LANCZOS)
for index,faces in enumerate(trees):
    for side in range(2):
        cards.paste(bake(faces,index//6,side*2),((index%6*2+side)*S,index//6*S))
cards.save(root/'art'/'crowns.webp',quality=91,method=6,exact=True)
preview=Image.new('RGB',cards.size,'#88baca')
preview.paste(cards,mask=cards.getchannel('A'))
preview.save(root/'output'/'crowns.jpg',quality=95)

