"""Layered mineral pigments, aerial perspective and the waterfall terrace."""
from arttools import *
from scipy.ndimage import gaussian_filter1d, gaussian_filter
W,H=2688,924
y,x=np.indices((H,W),dtype=np.float32)
u,v=x/W,y/H
shape=x.shape
rng=np.random.default_rng(6281)
def field(s=190,depth=6,strength=.6,stretch=1):
    return fbm(rng,shape,s,depth,strength,stretch)
def glow(cx,cy,k,falloff=1):
    return np.exp(-(((u-cx)*W/H)**2+(v-cy)**2)**(.5*falloff)*k)
def curve(points,blur):
    arr=np.interp(np.arange(W)/W,*zip(*points))
    return gaussian_filter1d(arr,blur)
def clouds(rgb):
    # A band of stars behind slow-smoked, curling cloud banks.
    dust=field(136,7,.73)
    mist=field(322,6,.75,2.8)
    feather=field(142,7,.72,5.9)
    flicker=field(18,4,.8)
    way=v-.29-.19*np.cos(8*u+2.88)+.082*dust
    silk=np.exp(-abs(way)*8)*sat(.36*dust+.14*flicker+.24)
    rgb+=colour('6999f8')*silk[...,None]*.67
    rgb+=colour('df55ec')*np.exp(-5*np.abs(way+.22))[...,None]*.124
    patch=np.exp(-((u-.498)/.091)**2)
    wisp=sat(.38*mist+.12*feather+.14*dust-.1)
    rgb=mix(rgb,colour('83c5f8'),wisp*.39)
    rgb+=colour('3bcdff')*(glow(.5,.398,4)*.8+glow(.493,.47,2)*.19)[...,None]
    # Shadowed ink wash, with a thin rim catching moonlight.
    gap=.2*np.exp(-(.53-u)**2*47)
    strata=v+.15*dust+.08*feather-.45-.15*np.sin(u*11)-gap
    cloud=smooth(strata,-.09,.18)
    rgb=mix(rgb,colour('111d57'),cloud*(.74-.46*patch))
    edge=np.exp(-abs(strata+.01)*18)*sat(.7-feather*.2)
    rgb+=colour('7c8dbe')*(edge*.37)[...,None]
    rgb+=colour('0ab4e3')*(glow(.52,.72,3)*.58)[...,None]
    rgb+=colour('a3a7ea')*(glow(.85,.53,6)*.43)[...,None]
    stars=sat((rng.random(shape)-.995)*204)
    flecks=sat((rng.random(shape)-.975)*40)
    rgb+=colour('ccedea')*((stars**4+flecks*silk)*sat(.38+dust*.64)*(1-cloud*.94))[...,None]
    return rgb
def landscape(rgb):
    a=field(120,6,.7,.44)
    b=field(42,5,.66,.22)
    q=field(16,4,.67,.42)
    trees=field(12,4,.74,1.53)
    haze=field(263,6,.69,5)
    belts=[
        ([(0,.3),(.09,.19),(.16,.44),(.225,.23),(.25,.57),(.283,.49),(.33,.39),(.38,.72),(.405,.67),(.43,.77),(.48,.91),(.56,.86),(.6,.67),(.65,.426),(.7,.69),(.77,.23),(.81,.02),(.86,.25),(1,.5)],'244778','71c8c8',37),
        ([(0,.12),(.053,.39),(.111,.27),(.164,.51),(.244,.51),(.264,.37),(.283,.328),(.304,.41),(.32,.697),(.349,.74),(.378,.626),(.398,.77),(.432,.83),(.46,1.02),(.58,.94),(.626,.71),(.68,.61),(.69,.42),(.726,.18),(.75,.31),(.77,.56),(.84,.47),(.92,.28),(1,.23)],'152e5e','2c94ac',24),
        ([(0,.27),(.04,.08),(.085,.035),(.125,.12),(.148,.37),(.164,.39),(.197,.42),(.221,.341),(.243,.42),(.253,.72),(.281,.677),(.308,.817),(.33,.804),(.39,.93),(.461,1.12),(.541,.99),(.624,.83),(.663,.88),(.68,.67),(.75,.615),(.83,.4),(.901,.1),(.955,.22),(1,.1)],'101d41','204474',17)
    ]
    for i,(shape_pts,shade,light,blur) in enumerate(belts):
        land=curve(shape_pts,blur)
        p=land+.048*a[20+i*74]+.018*b[23+i*74]+.014*q[33+i*74]
        r=p-v+.031*a+.008*q
        left=abs(u-.502)
        m=sat((.17+r)*3+.56*a+.22*q)
        ridge=smooth(.54*b+.2*q+.36*a-.12*trees,-.1,.8)
        breaks=smooth(r+.092*trees,.04,.22)
        values=.15+.31*ridge+.06*q+.07*trees
        lightdir=-(np.gradient(gaussian_filter(a*1.35+b*.49+q*.18,1.95),axis=1))*np.sign(u-.5)
        base=mix(colour(shade),colour(light),sat(values+lightdir*2))
        base*=sat(.95+.22*trees+.24*breaks+.061*ridge)[...,None]
        blue=colour(['76dafe','36b4d6','0a4771'][i])
        base=mix(base,blue,sat((.52+v*.46+.07*haze)*np.exp(-5*left)))
        line=np.exp(-abs(r)*64)*sat(.15+.45*lightdir+.23*trees)
        base+=colour('6cfbe0')*(line*.55)[...,None]
        fog=smooth(v+.06*haze,.39+i*.11,.92+i*.015)
        base=mix(base,colour(['66b9cc','438cba','114274'][i]),fog*(.88-.18*i))
        rgb=mix(rgb,base,smooth(-r,-.005,.003))
        rgb+=colour('75daff')*(sat(.7+haze*.19)*glow(.48,.894,3)*(.5-.083*i))[...,None]
    # Vertical veils in the water break up into silver-white striations.
    top=.476
    for k,(x0,w0) in enumerate([(.171,.023),(.141,.005),(.212,.009),(.103,.002),(.26,.0028)]):
        z=sat((v-top)/(1-top))
        width=w0*(1+.55*z**3)
        lines=field(10,4,.64,.083)
        fall=(u-x0-.0035*np.sin(v*5+k)+.00052*a*z)/width
        speed=field(6,3,.51,.091)
        silk=lines+.39*speed+.17*q
        alpha=smooth(v+q*.0025,top+k*.075,top+k*.075+.047)
        alpha*=smooth(abs(fall)+silk*.29,1.17,.74)
        white=sat(.66+.21*silk-.07*abs(fall)+z**6)
        rgb=mix(rgb,mix(colour('257aad'),colour('bbfff7'),white),alpha*.89)
        rgb+=colour('1debff')*(np.exp(-abs(fall)*.8)*.32*smooth(z,0,.26))[...,None]
        rgb+=colour('81ffd9')*(glow(x0,.99,11)*sat(.73+.31*trees))[...,None]*.67
    # Two near promontories at either side.
    bank=curve([(0,.42),(.047,.48),(.065,.71),(.125,.89),(.17,1.1),(.236,.94),(.255,.88),(.28,.846),(.315,.92),(.36,.99),(.48,1.32),(.63,.95),(.68,.89),(.758,.67),(.87,.47),(1,.20)],21)
    crest=bank+.046*a+.023*trees+.019*b
    cover=smooth(v-crest,-.002,.002)
    near=mix(colour('060f29'),colour('125364'),sat(.36*trees+.42*a+.32*b+.18))
    near+=colour('099ea4')*sat((crest-v+.06)*8)[...,None]*.49
    rgb=mix(rgb,near,cover)
    rgb+=colour('53d1ed')*(glow(.485,.99,4.3)*.52*sat(.48+.19*haze))[...,None]
    return rgb
def night():
    sky=palette(v,[(0,'030a2e'),(.25,'062765'),(.45,'146dac'),(.76,'5294be'),(1,'7979ad')])
    sky=landscape(clouds(sky))
    night_fall=(.61+.29*smooth(v,.16,1))
    sky=np.power(sat(sky/315),1.23)*night_fall[...,None]*270
    sky*=np.array([.84,1.,1.12])
    sky+=colour('050921')+colour('45206f')*(glow(.35,.78,5)*.37)[...,None]
    sky+=colour('07ffe0')*(glow(.17,.89,6)*.34)[...,None]
    sky+=(noise(rng,shape,1.6)*4)[...,None]
    image=to_image(sky)
    store(image,'valley',94)
    image.resize((1344,462),Image.Resampling.LANCZOS).save(STUDIES/'valley.png')
if __name__=='__main__':
    night()
