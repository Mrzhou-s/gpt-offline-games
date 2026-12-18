# 一条都不少 · 归潮航记宣传片

[下载正式母版](../../../../MV/归潮航记.mp4) · [游戏与操作](../../README.md) · [双猫湿信](../../src/tides/brinemail.js)

灯罩上的小鲸、铃铛滩的两串风铃、鲸歌湾的洄游和栈桥上的纸燕，都来自两只猫隔海寄出的信。片名取自第八封回信「鲸骨齿痕」。片尾保留了纸燕交换信笺的几秒钟。

| 位置 | 画面与声音 |
| --- | --- |
| 00:00 | 浮灯近景接船底的小鲸，先响高铃，再响低铃 |
| 00:08 | 两岸的栈桥、橘猫出港、抛竿和搏鱼 |
| 00:32 | 六次转阀，接水车、闸门升起和穿闸 |
| 00:46.5 | 同一段镜头在两个画境各拍一次，水光扫过桅杆 |
| 00:52.5 | 穿过水面，在展缸和沉船间下潜，声呐点亮宝箱 |
| 01:04 | 《风从橘海来》两小节原曲接沉月蛟跃海、竞速与季风 |
| 01:20.25 | 浪声退去，水滴触及海面，远处响起母鲸的声音 |
| 01:26 | 鲸群破水，船从鲸群间通过 |
| 01:40.5 | 双境题字与两岸的纸燕 |

## 摄影与后期

- `play.js` 在单独的拍摄进度中演出岸钓、船钓、水闸、展缸、潜艇、母港、合奏和竞速。动作由固定步长输入或场景状态驱动，取游戏画布，隐藏了外围界面。各场景可独立重拍。
- `ocean.js` 使用游戏海图、模型和环境，另设摄影机、天气与鲸蛟出场时刻。`lens.js` 和 `lens.frag` 负责景深和高光扩散。开篇特写用 `paper.frag` 把游戏里的手绘鲸投到灯罩上。摄影参数和这层纹样只用于影片。
- 水滴、动态片名和装饰光环由 `titles.js`、`title.frag` 独立绘制。纸燕由游戏的演出画面编排。字幕、画境擦除和镜头衔接由 `edit.py` 完成。成片为分镜剪辑，含专用运镜及过场动画。
- `overture.py` 为本片编写 58 小节管弦曲《两串风铃》，每分钟 120 拍。合奏段使用游戏中《风从橘海来》第 17 至 18 小节，先按原曲时间裁切，再从 119 拍变速到 120 拍。`soundstage.py` 合成风铃、海浪、木轮、声呐、水滴和鲸鸣，并完成立体声混音。
- 乐器采样源于 Versilian Studios 的 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE)，适用 CC0 1.0。`chamber.flac` 包含本片使用的 86 个裁剪单声道样本，`chamber.json` 保存样本顺序、长度和 PCM 校验值。字体和影片许可见[游戏说明](../../README.md#创作与许可)。

## 从源码重拍

在 `source/tides-of-homecoming/` 执行。需能运行 WebGL 2、WebCodecs H.264 的 Edge 和 Node 可加载的 Playwright。制片环境使用 Node 24.16、Edge 159、Python 3.12、NumPy 1.26.4、SciPy 1.13.1、Pillow 10.3、fontTools 4.63、Brotli 1.0.9、FFmpeg 9.0.2（含 libx264、AAC、FLAC、ebur128）。可通过 `FFMPEG` 指定可执行文件。

```powershell
node build.cjs
node tools/trailer/capture.cjs
node tools/trailer/capture.cjs --play
python -B -X utf8 tools/trailer/overture.py
python -B -X utf8 tools/trailer/soundstage.py
python -B -X utf8 tools/trailer/edit.py
python -B -X utf8 tools/trailer/check.py
```

拍摄副本、原始镜头、音频分轨与成片写入 `output/cinema/`。设置 `TRAILER_WORK` 可为整套命令指定其他工作目录。生成的每段镜头都带有游戏指纹、帧数和片段校验值。录制和编码会受浏览器、显卡、工具版本影响，重新拍摄可能有像素差异。

用 `node tools/trailer/capture.cjs --proof lamp calf` 查看开场的五帧构图，用 `node tools/trailer/capture.cjs --play --proof titles` 检查片名。录完素材后用 `python -B -X utf8 tools/trailer/edit.py --preview` 生成 1024 × 432、20 fps 的审片版 `review.mp4`。

## 复核正式母版

从仓库根目录执行 `git lfs pull --include="MV/归潮航记.mp4"` 取回正式 MP4。回到游戏源码目录后执行以下命令。只需 FFmpeg、Python、NumPy 和 SciPy，无需重拍。

```powershell
python -B -X utf8 tools/trailer/check.py "../../MV/归潮航记.mp4" --release
```

正式母版长 **1 分 56 秒**，2560 × 1080，60 fps，6,960 帧，H.264 High，BT.709，AAC-LC 48 kHz 立体声。文件为 **530,777,201 字节**。

- SHA-256 为 `fed0ece17f5d0abf38b5c3201eeb4b52706ee0fa012d0b8cbcfcceef8642940d`。
- 收录时完整解码，综合响度 −15.5 LUFS，真峰值 −1.6 dBTP。逐个对照合奏两小节的 16 个半拍，原曲波形相对剪辑时间线的最大偏差为 8.44 毫秒。此项检查衡量文件内的节拍对齐，播放设备的输出延迟另受硬件影响。
- 用 `node qa/check-guide.cjs` 可以在浏览器里从手册打开影片，跳播开头、画境交替、潜艇、合奏、鲸群、片名与结尾，再返回手册启动游戏。
