"""Make a lightweight 30fps edition for chat using two-pass H.264."""
from finish import subprocess,ff,out,dest,os
temp=out/'share.mp4'
common=[ff,'-nostdin','-y','-v','error','-i',str(dest)+'.mp4','-i',str(out/'master.wav'),'-map','0:v:0',
        '-vf','fps=30,scale=1280:544:flags=lanczos,setsar=1','-c:v','libx264','-preset','slow',
        '-b:v','2960k','-pix_fmt','yuv420p','-profile:v','high','-level:v','3.1','-g','90',
        '-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
        '-passlogfile',str(out/'small-pass')]
subprocess.run(common+['-pass','1','-an','-f','null','-'],check=True)
subprocess.run(common+['-pass','2','-map','1:a:0','-c:a','aac','-b:a','176k','-movflags','faststart',str(temp)],check=True)
print('Bytes',temp.stat().st_size)
os.replace(temp,out/'Coast-Rush-Share.mp4')
