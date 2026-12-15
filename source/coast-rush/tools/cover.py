from pathlib import Path
from PIL import Image,ImageOps
import sys
base=Path('output/v16')
if sys.argv[1]=='thumb':
 for i,name in enumerate(['0-95','1-239','2-210']):
  im=Image.open(base/sys.argv[2]/(name+'.jpg'))
  ImageOps.fit(im,(920,423),method=Image.Resampling.LANCZOS,centering=(.5,.39)).save('art/land'+str(i)+'.webp',quality=94,method=5)
else:
 sheet=Image.new('RGB',(1560,1936),'#051021')
 for i,name in enumerate(sys.argv[2:]):
  im=Image.open(base/(name+'.jpg'))
  thumb=ImageOps.fit(im,(1560,640),method=Image.Resampling.LANCZOS,centering=(.5,.51))
  sheet.paste(thumb,(0,648*i))
 sheet.save('Coast-Rush-1.6.jpg',quality=95)
 sheet.thumbnail((760,940))
 sheet.save(base/'print.jpg',quality=95)
