"""Repack the variable typeface after changing Chinese copy or chart labels."""
from pathlib import Path
import sys
import re
from fontTools.ttLib import TTFont
from fontTools import subset

root = Path(__file__).resolve().parent
out = root / 'assets'
source = Path(sys.argv[1]) if len(sys.argv)>1 else root.parents[1] / 'output/playwright/tides'
# Keep the original head.modified when repacking, not the machine's wall clock.
# The subsetter option alone does not change a TTFont opened by the caller.
font = TTFont(source / 'NotoSansSC.ttf', recalcTimestamp=False)
license_text = (source / 'OFL-NotoSansSC.txt').read_text(encoding='utf-8')
assert 'SIL OPEN FONT LICENSE' in license_text
build = (root.parents[1] / 'build.cjs').read_text(encoding='utf-8')
order = re.search(r'const order = \[([^\]]+)\]', build).group(1)
files = [root / (f+'.js') for f in re.findall(r"'(\w+)'", order)]
files += [root / 'style.css', root / 'voyage.css', root / 'page.html']
text = ''.join(f.read_text(encoding='utf-8') for f in files)
glyphs = set(map(ord,text)) | set(range(32,127)) | {160}
glyphs.difference_update([9,10,13,65279])
missing = glyphs - set(font.getBestCmap())
if missing:
    print('Uncovered characters:', ''.join(chr(c) for c in sorted(missing)))
    assert not any(0x3400 <= c <= 0x9fff for c in missing)

opts = subset.Options()
opts.recalc_timestamp = False
opts.hinting = False
sub = subset.Subsetter(options=opts)
sub.populate(unicodes=glyphs)
sub.subset(font)
font.flavor = 'woff2'
target = out / 'Harbor.woff2'
font.save(target)
(out / 'OFL-NotoSansSC.txt').write_text(license_text, encoding='utf-8')
packed = TTFont(target)
assert glyphs - set(packed.getBestCmap()) == missing
print(len(packed.getBestCmap()), 'characters;', target.stat().st_size, 'bytes')
