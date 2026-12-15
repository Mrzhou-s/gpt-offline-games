# 《疾风海岸》实机预告《风从海上来》

[合集宣传片母版](../../../../MV/疾风海岸.mp4)为 60 秒、1920 × 816、60 帧每秒、H.264 和 AAC 立体声，完整保留修正后的九境漫游开场。母版经 Git LFS 存储，克隆后可用 `git lfs pull` 获取。文件大小为 165,590,483 字节，SHA-256 为 `7fcfc5a915afd07fd7f6518ba67293e30e013c7da31fed517a9268f5ac601180`。游戏版本为 v1.7.5，片中镜头为 v1.7.4。

重制会在源码工程根目录生成 Coast-Rush-1.7.4-Trailer.mp4 和同名 JPG。原始录制帧、无损音轨、历史成片与封面仅保留在本地开发工程。

## 分镜与素材

- 0 至 12 秒从白帆灯塔切入星港夜街，以车灯、轮毂、排气口特写接发车倒计时。
- 12 至 26 秒跟随白浪驶过海桥，转向绯叶山道、赤岩峡谷与风铃花丘。
- 26 至 36 秒经过千樱浮桥、茶山、海上摩天轮与北辰天文台。
- 36 至 54 秒从极光星湖进入霓虹隧道，漂移出弯，冲过星港终点。
- 最后 6 秒回到晴岬海岸，展示游戏原版标志。

竞速部分用脚本控制 1.7.4 的驾驶输入，以 120 Hz 模拟并用游戏回放系统采样。部分跟车镜头隐藏对手车，部分镜头做了变速。结束线后额外按末帧速度滑行约 0.16 秒。自由漫游场景通过摄影模式沿路线运镜。画面由本地 Three.js 渲染，后期加入调色、片名与仪表。仪表读取本次回放的车速、名次和能量。音乐、引擎、轮胎和转场声均为本片单独合成。封面取自另一次星港拍摄。

## 重制

在项目根目录运行。需要当前工程的依赖、Edge、能被 Node 解析的 Playwright、Python 3、Pillow、NumPy、SciPy 和支持 libx264 的 FFmpeg。需要 Bahnschrift、Segoe UI Black、Impact、Noto Sans SC 可变字体。默认从 Windows 字体目录读取，可用 TRAILER_FONTS 指定字体目录。字体文件不随工程分发。FFmpeg 可放在 PATH 或用环境变量 FFMPEG 指向可执行文件。工作目录需留出约 3 GB 供中间帧及成片使用。重新生成会覆盖同名预告片文件。

```powershell
$env:PYTHONUTF8 = '1'
node tools/trailer/record.cjs render
node tools/trailer/record.cjs art
node tools/trailer/mark.cjs
python tools/trailer/score.py
python tools/trailer/motor.py
python tools/trailer/mix.py
python tools/trailer/finish.py preview
python tools/trailer/finish.py film
python tools/trailer/poster.py
python tools/trailer/share.py
python tools/trailer/check.py
node tools/trailer/playback.cjs
```

如需从高清母片生成另行分享的小体积预览版，在源码工程根目录运行以下命令。可省略 --audio，改用母片的音轨。生成结果随 FFmpeg 版本略有差异，输出超过 22 MiB 时脚本会报错。

~~~powershell
python tools/trailer/web.py Coast-Rush-1.7.4-Trailer.mp4 output/trailer/疾风海岸.mp4 --audio output/trailer/master.wav
~~~

摄影钩子只插入拍摄专用的内存构建。调整 `edit.cjs` 后，可用 `node tools/trailer/record.cjs proof` 预览所有镜头的首、中、尾。时间不变时可用 `node tools/trailer/record.cjs render home` 单独重拍冲线镜头，并从生成车辆声开始重新混音与合成。若更改镜头时长，需要重拍受影响的所有帧。

`output/trailer` 内保留了配乐 `score.wav`、车辆环境声 `motor.wav`、混音 `master.wav`、分镜 `shots.json` 和原始帧及遥测 `raw`。检查结果分别在 `verification.json` 和 `playback.json`，正片的 32 镜头预览在 `check-60/contact.png`。
