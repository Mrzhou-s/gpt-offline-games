from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFont
import sys
base=Path('output/v17')/sys.argv[1]
target=Path('art/travel')
target.mkdir(exist_ok=True)
canvas=Image.new('RGB',(2160,1230),'#091825')
for i in range(18):
    im=Image.open(base/f'img{i}.jpg').convert('RGB')
    ImageOps.fit(im,(608,290),method=Image.Resampling.LANCZOS,centering=(.5,.12)).save(target/f'{i}.webp',quality=89,method=5)
    if i%2==0:
        n=i//2
        thumb=ImageOps.fit(im,(712,402),method=Image.Resampling.LANCZOS)
        canvas.paste(thumb,((n%3)*724,(n//3)*414))
canvas.save('Coast-Rush-1.7.jpg',quality=95)
canvas.thumbnail((1260,780))
canvas.save('output/v17/mosaic.jpg',quality=95)
