"""Illustrate storm banks as eroded, self-shadowed height fields.
The GPU-independent game draws birds, the sun and luminous sails in front.
"""
from arttools import *
from scipy.ndimage import gaussian_filter
import sys

swatches = [
    {
      'sky':'0a2854 175c90 5389ac d895ac ff987c ffb667 ffda8a',
      'cloud':'272952 49457b 966598 e87c8b ff9d72 ffc56d fff4b2',
      'sun':'fff4a7','halo':'ff862d','space':'001843','fog':'ffb078','shadow':'203d68',
    },
    {
      'sky':'0c4782 1379b5 12a8cf 65d3dd a5ede2 ffdcaa fff4cd',
      'cloud':'325b99 3c8fbd 82cddc bfe4e8 fdeadd fff5d0 ffffbf',
      'sun':'ffffe4','halo':'faffbc','space':'06407d','fog':'dafad9','shadow':'1269ae',
    },
    {
      'sky':'070d35 161f56 2d347a 6664bc aa75c9 f992bd fcc1b0',
      'cloud':'121445 272461 443693 8756ad bc6ab7 f58cba ffd9c2',
      'sun':'d6fcff','halo':'80f9e4','space':'0c0b39','fog':'827add','shadow':'0c214e',
    }
]
w,h = 2880, 966
shape=(h,w)
Y,X=np.indices(shape,dtype=np.float32)
u=X/w
v=Y/h
sun_x=.557
sun_y=.858

# Carve a large window of open sky between the masses on either side.
def cloudfield(rng, banks):
    field = np.full(shape,-400,np.float32)
    for x,y,width,height in banks:
        x0,y0=x*w,y*h
        rx,ry=width*w,height*h
        for j in range(int(rx/11)):
            p=rng.uniform(-1,1)
            strength = (1-p**2)**.6
            s=rng.uniform(.11,.5)*(.17+.83*strength)
            a=x0+p*rx
            b=y0-ry*strength*rng.uniform(.05,.8)
            rr=ry*s
            if j==0:
                a,b,rr=x0,y0-ry*.22,ry*.7
            xs=rr*rng.uniform(1,1.7)
            a0,a1=max(0,int(a-xs*2)),min(w,int(a+xs*2+1))
            b0,b1=max(0,int(b-rr*2)),min(h,int(b+rr*2+1))
            if a1<=a0 or b1<=b0:continue
            window=np.s_[b0:b1,a0:a1]
            d1=(X[window]-a)/xs
            d2=(Y[window]-b)/rr
            distance=rr*(1.-np.sqrt(d1*d1+d2*d2))
            np.maximum(field[window],distance,out=field[window])
        slit=np.sqrt(((X-x0)/rx)**2+((Y-y0)/(.26*ry))**2)
        np.maximum(field, ry*.26*(1-slit),out=field)
    return field

def shade_bank(layer,img,field,rng,pal):
    amp=(1,.58,.48)[layer]
    scale=122*amp
    small=fbm(rng,shape,scale*.26,5,.61,1.7)
    ripple=fbm(rng,shape,scale,5,.48,1.26)
    stroked=noise(rng,shape,14,5)
    d=field+amp*(small*9+ripple*27+stroked*2)
    mask=smooth(d,-1.4,.8)
    # The lip faces the horizon and picks up golden sunset light.
    f=gaussian_filter(d,sigma=3.2*amp)
    ny,nx=np.gradient(f)
    direct=(sun_x-u)*nx*2.8+(sun_y-v)*ny*.9
    thickness=sat(d/(116*amp))
    edges=(1-smooth(d,.3,9*amp))
    softness=1-sat(d/(69*amp))
    dist=np.hypot((u-sun_x)*2.2,v-sun_y)
    cloudlight=.49+.27*v+.20*softness+.090*direct+.04*ripple-.32*thickness-.21*dist
    cloudlight+=.18*edges*sat(.45+direct*1.2)+.025*small+.04*layer
    # Tonal terraces and fine dry-brush grain keep distant clouds illustrative.
    cloudlight=mix(cloudlight,np.floor(cloudlight*12+.35)/12,.39)
    cloud=palette(cloudlight,list(zip([0,.21,.405,.565,.712,.867,.99],pal['cloud'].split())))
    cloud=mix(cloud,colour(pal['shadow']),sat((.52-v)*1.2))
    return mix(img,cloud,mask*(.97-layer*.076))

def render(idx):
    rng=np.random.default_rng(7133+idx)
    pal=swatches[idx]
    wide=fbm(rng,shape,415,6,.59,2.85)
    z=v+wide*.038
    sky=palette(z,list(zip([0,.24,.40,.57,.75,.89,1.04],pal['sky'].split())))
    dist=np.hypot((u-sun_x)*2.36,(v-sun_y))
    sky=mix(sky,colour(pal['halo']),np.exp(-dist**2*5)*(.82 if idx!=2 else .17))
    # Windblown cirrus trails.
    plumes=fbm(rng,shape,196,6,.6,7.6)
    wisps=sample(plumes,X,Y+41*np.sin(u*8+.6)+wide*8)
    sky=mix(sky,colour(pal['fog']),sat((wisps-.38)*.7)*smooth(v,.02,.43)*.5)
    banks=[
     [(-.04,.68,.25,.33),(.115,.674,.178,.19),(.268,.746,.14,.063),
      (.883,.75,.17,.142),(1.025,.6,.173,.39),(.786,.635,.085,.048)],
     [(.006,.495,.138,.358),(.148,.612,.103,.113),(.23,.633,.07,.041),(.333,.699,.076,.024),
      (1.015,.395,.20,.225),(.825,.511,.091,.058),(.803,.47,.065,.024),
      (.741,.701,.125,.048),(.382,.464,.082,.031),(.448,.796,.064,.031)],
     [(.08,.87,.18,.148),(.257,.888,.156,.113),(.367,.859,.092,.064),(.468,.9,.043,.023),
      (.893,.901,.27,.13),(.724,.89,.09,.078),(.666,.938,.07,.041),(.49,.961,.06,.023)]]
    if idx==1:
        banks[0]=[(-.046,.798,.231,.622),(.154,.774,.156,.24),(.29,.78,.097,.08),
                  (.881,.765,.14,.247),(.996,.78,.119,.569)]
    if idx==2:
        banks[0]=[(-.1,.79,.254,.28),(.154,.83,.171,.14),(.90,.774,.312,.118)]
        # Curtains of polar light above the cove.
        band=fbm(rng,shape,256,5,.51,.09)
        for k in range(2):
            base=.34+k*.14+.103*np.sin(u*8+.64)+.05*np.sin(u*17)+.016*np.cos(u*34)+band*.012
            glow=np.exp(-np.abs(v-base)*np.where(v>base,37,8))
            tint=colour(['13f1c9','51a8ff'][k])
            sky+=glow[...,None]*tint*(.42+.105*band[...,None])
    for layer in [2,0,1]:
        field=cloudfield(rng,banks[layer])
        sky=shade_bank(layer,sky,field,rng,pal)

    beamfield=fbm(rng,(32,2400),65,6,.5)
    a=np.arctan2(sun_y-v,(u-sun_x)*2.97)
    rays=sample(beamfield,a*545+129.,np.zeros(shape,dtype=np.float32)+3)
    radiance=smooth(v,.02,.69)*np.exp(-dist*1.37)*.6
    sky+=np.maximum(0,rays[...,None]+.48)*radiance[...,None]*colour(pal['sun'])*.225
    for attenuation, strength in [(4,.39),(8,.55),(17,.8)]:
        sky=mix(sky,colour(pal['sun']),np.exp(-dist*attenuation)*strength)
    sky=mix(sky,colour(pal['fog']),smooth(v,.916,1)*.59)
    halo=(1.-smooth(v,.75,1))*np.exp(-dist*8)
    sky+=halo[...,None]*colour(pal['halo'])*.13
    # Cool the zenith and keep the title corner legible.
    shade=sat(.62-u*.6-v*.89)*.74
    sky=mix(sky,colour(pal['space']),shade)
    grains=noise(rng,shape,2.3,1.5)*2.7+noise(rng,shape,6,2.7)*1.6
    sky+=grains[...,None]
    img=to_image(sky)
    store(img,'sky'+str(idx),92)
    img.resize((1280,429),Image.Resampling.LANCZOS).save(STUDIES/('sky'+str(idx)+'.png'))

if __name__ == '__main__':
    for index in map(int,sys.argv[1:] or range(3)):
        render(index)
