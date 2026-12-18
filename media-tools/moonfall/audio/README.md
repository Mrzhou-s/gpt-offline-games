# 泊月音频

[sound.py](sound.py) 合成《此行有迹》的配乐和音效，写入 music.wav 和 mix.wav。依赖 Python、NumPy、SciPy。先用录制脚本生成完整的 trace.json。配乐和音效根据这份录制数据合成。

从仓库根目录运行：

    python media-tools/moonfall/audio/sound.py output/moonfall-film/raw

完整顺序见[视频制作](../video/)。
