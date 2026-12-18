"""Theatrical edit of 一条都不少. Cuts are on the 60 Hz source grid.
Run with --preview for a smaller review copy with the same sound and timing.
"""
import argparse
from contextlib import ExitStack, contextmanager
from dataclasses import dataclass
from hashlib import sha256
from io import BytesIO
import json
import os
import subprocess
import time

from fontTools.ttLib import TTFont
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from bank import FF, HERE, WORK

ROOT = HERE.parents[1]
FRAMES = 60
SECONDS = 116
EDIT = [
    # Time on the timeline, take, in-point in seconds.
    (0,"lamp",0), (4,"calf",0), (8,"bridge",.5), (12,"sunrise",.5),
    (15,"scarf",0), (17,"canvas",0), (20,"harbor",0), (24,"skim",0),
    (26,"casting",0), (28,"shoal",.2), (29.5,"casting",4.5),
    (32,"circuit",0), (35,"wheel",0), (36.5,"unseal",0), (38.5,"pass",0),
    (42,"terraces",.25), (44.5,"twinDay",0), (48.5,"palace",.25),
    (51,"relic",0), (52.5,"deep",0), (54,"lanternTank",.25),
    (56,"wreck",8), (60,"lanterns",.2), (62.5,"market",.5),
    (64,"ensemble",0), (68,"dragon",0), (72,"race",2.2),
    (73.5,"monsoon",0), (75.5,"race",4.7), (77.5,"beacon",0),
    (78.5,"sprint",.25), (80.25,"drop",0), (82,"hush",0),
    (86,"rise",0), (89,"pod",.3), (91.5,"escort",.8),
    (94,"chorus",0), (100.5,"titles",0), (109.5,"gulls",2.25)
]
LETTERS = [
    (.67, 4.78, "还记得那头小鲸吗？"),
    (8.19, 11.88, "说好等它长大，带鲸群回家。"),
    (60.19, 63.91, "你开船，我守灯。"),
    (111.05, 115.63, "一条都不少。")
]


@dataclass(frozen=True)
class Layer:
    name: str
    start: float
    duration: float
    source: float
    effect: str


# The two parallel passes across the threshold share camera and lens exactly.
LAYERS = {
    "calf": Layer("bridge",7.5,.5,0,"incoming"),
    "twinDay": Layer("twinNight",44.5,4,0,"twilight"),
    "deep": Layer("relic",52.5,.5,1.5,"plunge"),
    "lanternTank": Layer("deep",54,.5,1.5,"outgoing"),
    "titles": Layer("chorus",100.5,.5,6.5,"outgoing"),
    "gulls": Layer("titles",109.5,.5,9,"coda")
}


def smooth(u):
    u = np.clip(u, 0, 1)
    return u*u*(3-2*u)


def verify(take, first, count, game):
    path = WORK/"takes"/(take+".mp4")
    spec = json.loads(path.with_suffix(".json").read_text(encoding="utf-8"))
    if spec["game"] != game or spec["unit"] not in ("ocean","play"):
        raise ValueError("Different game version: "+take)
    assert (spec["width"],spec["height"],spec["fps"]) == (2560,1080,FRAMES)
    assert first+count <= spec["frames"], (take,first,count,spec["frames"])
    # Verify files in chunks. This also catches a truncated previous rendering.
    stream = sha256()
    with path.open("rb") as file:
        for data in iter(lambda:file.read(1048576),b""):
            stream.update(data)
    if spec["sha256"] != stream.hexdigest():
        raise ValueError("Re-shoot "+take)
    return path


@contextmanager
def frames(take, offset, duration, size, stride, game):
    first = round(offset*FRAMES)
    n = round(duration*FRAMES)
    assert n % stride == 0
    path = verify(take,first,n,game)
    w,h = size
    video_filter = f"scale={w}:{h}:flags=lanczos:in_color_matrix=bt709,format=rgb24"
    if stride!=1:
        video_filter = f"select='not(mod(n,{stride}))'," + video_filter
    args = [FF,"-v","error","-ss",f"{first/FRAMES:.8f}","-threads","3","-i",path,
            "-an","-vf",video_filter,"-fps_mode","passthrough","-frames:v",str(n//stride),
            "-f","rawvideo","pipe:1"]
    with subprocess.Popen(args,stdout=subprocess.PIPE) as proc:
        def read():
            data = proc.stdout.read(w*h*3)
            if len(data)!=w*h*3:
                raise EOFError(take+" ended early")
            return Image.frombytes("RGB",size,data)
        try:
            yield read
        finally:
            proc.stdout.close()
        if proc.wait():
            raise RuntimeError("Decoding "+take+" failed")


def load_type(lines):
    font = TTFont(ROOT/"src/tides/assets/Harbor.woff2",recalcTimestamp=False)
    missing = {ch for ch in lines if ord(ch) not in font.getBestCmap()}
    if missing:
        raise ValueError("Missing glyphs: "+str(missing))
    font.flavor = None
    packed = BytesIO()
    font.save(packed)
    packed.seek(0)
    face = ImageFont.truetype(packed,112)
    face.set_variation_by_axes([490])
    return face


def mask(array):
    return Image.fromarray(np.clip(array*255+.5,0,255).astype(np.uint8))


class Intertitle:
    """A short message across the cut, with no shift as the background changes."""
    def __init__(self, size, text, font):
        self.width, self.height = size
        letters = Image.new("L",(2560,240))
        draw = ImageDraw.Draw(letters)
        # The terminal punctuation hangs outside the optical centre.
        advances = [font.getlength(c)+(2 if c in "，。？" else 17) for c in text]
        x = 1280-sum(advances)*.5 + 34
        for c,step in zip(text,advances):
            draw.text((round(x),159),c,255,font,anchor="ls")
            x+=step
        box = letters.getbbox()
        crop = letters.crop(box)
        line = Image.new("L",(2560,240))
        line.paste(crop,((2560-crop.width)//2,(240-crop.height)//2))
        w = self.width
        line = line.resize((w//2,round(w*120/2560)),Image.Resampling.LANCZOS)
        strip = Image.new("L",(w,round(w*390/2560)))
        strip.paste(line,(w//4,round(w*185/2560)))
        # A travelling letter rides on a pool of shade. The horizon stays visible.
        u = np.linspace(-1,1,w,dtype="f")[None,:]
        v = np.linspace(-1.88,1.1,strip.height,dtype="f")[:,None]
        bg = mask(.68*np.exp(-4.7*u*u-1.07*v*v))
        self.art = Image.new("RGBA",strip.size,(1,10,22,0))
        self.art.putalpha(bg)
        def apply(alpha,colour):
            ink = Image.new("RGBA",strip.size,colour)
            ink.putalpha(alpha)
            self.art.alpha_composite(ink)
        apply(strip.filter(ImageFilter.GaussianBlur(w/620)),(6,14,26))
        apply(strip,(255,241,205))
        self.alpha = self.art.getchannel("A")
        self.print = self.art.convert("RGB")

    def paint(self, image, t, first, last):
        alpha = smooth((t-first)/.43)*smooth((last-t)/.39)
        lift = round(16*self.width/2560 * (1-smooth((t-first)/.81)))
        m = self.alpha if alpha>.999 else self.alpha.point(lambda x:x*alpha)
        image.paste(self.print,(0,self.height-self.print.height+lift),m)


class Wipes:
    def __init__(self,size):
        self.size = size
        self.x = np.linspace(0,1,1000,dtype="f")[None,:]
        self.y = np.linspace(0,1,422,dtype="f")[:,None]
        self.honey = Image.new("RGB",size,(255,235,177))
        self.aqua = Image.new("RGB",size,(173,246,255))
        self.black = Image.new("RGB",size,(0,2,6))
        self.sun = {}
        for x,y in ((.51,.52),(.53,.42),(.48,.67)):
            field = .55*np.exp(-5.8*(self.x-x)**2-1.48*(self.y-y)**2)
            field += .4*np.exp(-8*(self.x-x)**2-149*(self.y-y)**2)
            self.sun[x,y] = mask(field).resize(size,Image.Resampling.BILINEAR)

    def layer(self,frame,other,kind,u):
        if kind=="incoming":
            return Image.blend(frame,other,float(smooth(u)))
        if kind=="outgoing":
            return Image.blend(other,frame,float(smooth(u)))
        if kind=="coda":
            if u<.5:
                return Image.blend(other,self.black,float(smooth(u*2)*.975))
            return Image.blend(self.black,frame,float(.025+.975*smooth(u*2-1)))
        if kind=="plunge":
            d = self.y+1.48*smooth(u)-1.25+.051*np.sin(15*self.x+u*11)
            d += .014*np.cos(self.x*78+9*u)
            weight = smooth(.5 - d*5.7)
            foam = .53*np.exp(-abs(d)*23.)+.17*np.exp(-abs(d-.067)*38.)
        elif kind=="twilight":
            v = (u-.5)*4
            if v<-.69:
                return frame
            if v>.69:
                return other
            # A standing seam of spray passes over the mast on the downbeat.
            d = self.x-1.57*smooth(.5+v/1.37)+.296-.13*(self.y-.5)
            d += .027*np.sin(self.y*7+v*8)+.009*np.sin(self.y*29+v*17)
            d += .003*np.cos(self.y*133+v*19)
            weight = smooth(.5 - d*5.3)
            foam = .68*np.exp(-abs(d)*93) + .18*np.exp(-abs(d)*21)
            foam += .59*np.exp(-abs(d+.015*np.cos(28*self.y))*277)
            foam += .32*np.exp(-abs(d-.021*np.sin(14*self.y+7*v))*250)
        else:
            raise ValueError(kind)
        a = mask(weight).resize(self.size,Image.Resampling.BILINEAR)
        b = mask(foam).resize(self.size,Image.Resampling.BILINEAR)
        frame.paste(other,(0,0),a)
        frame.paste(self.aqua,(0,0),b)
        return frame

    def light(self,image,t):
        for cut,span,power,focus,warm in [
                (4,.23,.36,(.51,.52),False), (12,.32,.38,(.53,.42),True),
                (20,.39,.48,(.53,.42),True), (38.5,.34,.61,(.51,.52),True),
                (60,.24,.33,(.48,.67),False), (68,.19,.46,(.48,.67),False)]:
            if abs(t-cut)<span:
                value = power * (1-abs(t-cut)/span)**2
                image.paste(self.honey if warm else self.aqua,(0,0),
                            self.sun[focus].point(lambda x:x*value))
        opacity = 1.
        if t<.83:
            opacity = smooth(t/.83)
        elif 80<t<80.25:
            opacity = 1.-.89*smooth((t-80)/.25)
        elif 82<=t<82.85:
            opacity = .18+.82*smooth((t-82)/.85)
        elif t>115.24:
            opacity = smooth((115.99-t)/.75)
        if opacity!=1:
            return Image.blend(self.black,image,float(opacity))
        return image


def edit(size, stride):
    game = sha256((ROOT/"index.html").read_bytes()).hexdigest()
    face = load_type("".join(s for _,_,s in LETTERS))
    captions = [(a,b,Intertitle(size,c,face)) for a,b,c in LETTERS]
    wipes = Wipes(size)
    for (at,take,offset),end in zip(EDIT, [x[0] for x in EDIT[1:]]+[SECONDS]):
        print(f"{at:6.2f}  {take}",flush=True)
        with ExitStack() as bank:
            read = bank.enter_context(frames(take,offset,end-at,size,stride,game))
            layer = LAYERS.get(take)
            if layer:
                assert at<=layer.start and layer.start+layer.duration<=end
                aux = bank.enter_context(frames(layer.name,layer.source,layer.duration,size,stride,game))
            for i in range(round(at*FRAMES),round(end*FRAMES),stride):
                t = i/FRAMES
                image = read()
                if layer and layer.start<=t<layer.start+layer.duration:
                    u = (t-layer.start)/layer.duration
                    image = wipes.layer(image,aux(),layer.effect,u)
                image = wipes.light(image,t)
                for start,stop,caption in captions:
                    if start<=t<=stop:
                        caption.paint(image,t,start,stop)
                yield image


def print_film(preview):
    size = (1024,432) if preview else (2560,1080)
    stride = 3 if preview else 1
    fps = FRAMES//stride
    target = WORK/("review.mp4" if preview else "归潮航记.mp4")
    partial = target.with_suffix(".partial.mp4")
    args = [
        FF,"-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{size[0]}x{size[1]}",
        "-r",str(fps),"-i","pipe:0","-i",WORK/"mix.wav","-map","0:v:0","-map","1:a:0",
        "-vf","scale=out_color_matrix=bt709:flags=lanczos,format=yuv420p,"
              "setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709",
        "-colorspace","bt709","-color_trc","bt709","-color_primaries","bt709","-color_range","tv",
        "-c:v","libx264","-preset","veryfast" if preview else "medium",
        "-crf","18" if preview else "15","-threads","12","-g",str(2*fps),
        "-x264-params","colorprim=bt709:transfer=bt709:colormatrix=bt709",
        "-c:a","aac","-ar","48000","-b:a","320k","-movflags","+faststart+write_colr",
        "-metadata","title=归潮航记 · 一条都不少",
        "-metadata","comment=游戏实机演出与引擎运镜，片名及水滴为独立动画。原创配乐《两串风铃》，管弦音源 VSCO 2 CE (CC0)。",
        "-metadata","copyright=GPT制作网页离线小游戏合集 · 仅限非商业使用，第三方内容沿用原许可",
        "-metadata:s:a:0","handler_name=两串风铃 · Stereo",
        "-metadata:s:v:0","handler_name=归潮航记 · Tides of Homecoming",
        partial
    ]
    began = time.monotonic()
    total = 0
    with subprocess.Popen(args,stdin=subprocess.PIPE) as job:
        for image in edit(size,stride):
            job.stdin.write(image.tobytes())
            total+=1
        job.stdin.close()
        if job.wait() or total != SECONDS*fps:
            raise RuntimeError("Incomplete film")
    os.replace(partial,target)
    print(target.name,total,"frames,",target.stat().st_size,"bytes,",
          round(time.monotonic()-began,1),"s")


if __name__=="__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview",action="store_true")
    print_film(parser.parse_args().preview)
