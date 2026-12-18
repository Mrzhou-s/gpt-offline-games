# 泊月视频

使用[泊月 v1.2.3 的离线游戏](../../../source/moonfall/index.html)重新拍摄《此行有迹》。依赖 Node、可被 Node 解析的 Playwright、Edge、Python、NumPy、SciPy、Pillow 和 FFmpeg。字幕使用 Windows 字体目录中的 Noto Sans SC、Noto Serif SC 可变字体，以及 Arial、Consolas、Times New Roman、Bahnschrift。

从仓库根目录运行：

    $raw = 'output/moonfall-film/raw'
    node media-tools/moonfall/video/capture.cjs $raw
    python media-tools/moonfall/audio/sound.py $raw
    python media-tools/moonfall/video/finish.py $raw --ffmpeg ffmpeg --title output/moonfall-film/Moonfall-Trace
    python media-tools/moonfall/video/cover.py $raw

[camera.js](camera.js) 定义实机镜头。[finish.py](finish.py) 用完整的 1,800 帧和混音合成 60 秒宣传片，[cover.py](cover.py) 将海报候选图写入同一工作目录的 post 子目录。正式成片见 [MV/泊月.mp4](../../../MV/泊月.mp4)。
