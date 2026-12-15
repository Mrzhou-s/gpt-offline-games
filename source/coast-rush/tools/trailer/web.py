"""Compress the corrected 60 fps trailer master for the collection."""
import argparse
from pathlib import Path
import os
import subprocess
from tempfile import TemporaryDirectory


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('master', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--audio', type=Path, help='Optional lossless mix instead of the master audio track.')
    args = parser.parse_args()
    if args.output.exists():
        parser.error('The output already exists. Choose a new file name.')
    ffmpeg = os.environ.get('FFMPEG', 'ffmpeg')
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix='coast-trailer-', dir=args.output.parent) as scratch:
        scratch = Path(scratch)
        temp = scratch / 'web.mp4'
        common = [ffmpeg, '-nostdin', '-loglevel', 'error', '-i', str(args.master)]
        if args.audio:
            common += ['-i', str(args.audio)]
        common += [
            '-map', '0:v:0', '-vf', 'scale=1694:720:flags=lanczos,setsar=1',
            '-c:v', 'libx264', '-preset', 'slow', '-threads', '12', '-profile:v', 'high',
            '-b:v', '2830k', '-pix_fmt', 'yuv420p', '-g', '120',
            '-color_range', 'tv', '-colorspace', 'bt709', '-color_trc', 'bt709',
            '-color_primaries', 'bt709', '-passlogfile', str(scratch / 'coast-pass'),
        ]
        subprocess.run(common + ['-pass', '1', '-an', '-f', 'null', '-'], check=True)
        subprocess.run(common + [
            '-pass', '2', '-map', '1:a:0' if args.audio else '0:a:0',
            '-c:a', 'aac', '-b:a', '176k', '-ar', '48000',
            '-map_metadata', '-1', '-movflags', '+faststart',
            '-metadata', 'title=疾风海岸 COAST RUSH ｜ 风从海上来',
            '-metadata', 'comment=疾风海岸 v1.7.4 实机宣传片 · 原创配乐 · GPT制作网页离线小游戏合集 · 非商业使用许可 1.0，见仓库 LICENSE',
            str(temp),
        ], check=True)
        size = temp.stat().st_size
        if size > 22 * 1024**2:
            raise SystemExit(f'Web edition is {size / 1024**2:.3f} MiB. Lower the video bitrate.')
        temp.replace(args.output)
        print(f'{args.output}: {size} bytes')


if __name__ == '__main__':
    main()
