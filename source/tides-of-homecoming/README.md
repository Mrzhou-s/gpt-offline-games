# 归潮航记 · Tides of Homecoming

[下载游戏](../../games/归潮航记.html) · [航海手册](航海手册.html) · [看宣传片《一条都不少》](../../MV/归潮航记.mp4) · [制作记录与费用](../../提示词/归潮航记.md)

![同一片海上的霞帆与月纱](双境.jpg)

红帆港的橘猫和月下町的灰猫曾救过一头小鲸。如今北边有了回声，两位老朋友要兑现儿时的约定。你掌舵，他们在两岸守灯。

## 第一趟航行

在 GitHub 的游戏文件页下载完整 HTML，保存到本地，用启用硬件加速的 Edge 打开。单独这一个文件就能离线玩。手册可另外下载，里面有 15 张可放大的游戏画面、画境对照滑杆、操船和钓鱼图解，以及能跟拍试听的两段原声。

1. 按 **V** 比较霞帆和月纱。两只猫有自己的船、帆、灯和天空。切换时船位、时间和背包都随你一起走。
2. 按 **Tab** 打开船舱，选「领航至最近港口」。跟着金色罗盘回红帆港，靠近后按 **E** 上栈桥。等浮漂猛沉再提竿，收线时给鱼留一点余量。
3. 带着第一条鱼回港。急需现金就看报价，想把它留下就送进珊瑚浅海。水族馆会随游玩时间积累门票，休息到天亮只会推进世界时钟。
4. 去破浪堤转动水路。先点亮花灯就能开闸，再接好所有漏口可借潮通行。回港花 125 金币换第一面翼帆，下一趟可以带货出海。

| 场景 | 键鼠 | 触屏 |
| --- | --- | --- |
| 航行 | W 前进，A / D 转舵，空格乘风，E 互动 | 按住海面拖动，轻点靠港或海上提示 |
| 船钓 | F 进出，按住水面蓄力，松开抛竿，B 换饵 | 长按抛竿，跟随张力和鱼的动作调整 |
| 导航 | M 海图，J 日志，B 物资，Tab 船舱 | 点仪表旁的按钮，在船舱查看玩法指南 |
| 画境与拍照 | V 打开画境，可另存无界面海报 | 点左上角小帆 |
| 合奏 | D / F / J / K，长音按住，双音同时按 | 点按四条音轨，首次可选「听潮」 |

<details>
<summary>鲸歌湾的回响与远征条件（含剧透）</summary>

修通四座水闸，在相应海域完成合奏，并至少获得三枚潮汐印记。印记需要同时有打捞和放流两种来源。回到鲸歌湾敲钟，潮水会带回鲸群。

八处沉点的海图要随金环信箱一起带回水面。收全八张，按航段标记远航，到鲸歌湾重现星图顺序。双猫的湿信也要在两岸转交，才会收到回信。

</details>

## 存档与运行环境

- 浏览器在本地 `localStorage` 写入 `sunset-pier.homecoming.v1`。启动时还会顺序查找 `sunset-pier.tides.v2` 和 `sunset-pier.progress.v1`，补齐旧档中缺少的字段。
- 换浏览器、移动或改名之前，先用「船舱 → 偏好与存档 → 导出存档」留一份 JSON。换到新位置后在同一处导入，核对金币和渔获再确认。《落日钓场》的导出入口在旧版设置中。浏览器可能为不同的本地文件分配独立存储。
- 完整 3D 画境需要 WebGL 2。图形上下文丢失时可继续在海图上操作。桌面验证环境为 Windows、Edge 159。触屏使用 Edge 的 390 × 844 竖屏模拟，实际手机上的本地文件权限、性能与音乐延迟仍需真机验证。

## v1.0.0 · 首次收录

从《落日钓场》演变为一张连续海图上的航海游戏。四港共享风向、潮汐、行情和节日。八类货物的买家会变，水闸点亮后水道和贸易随之改变。船钓和岸钓共用活水舱，鱼获可交易、做菜、交单、送展或放流。

新增三座展缸、五槽船改、副船、母港建筑、乐谱与外观。按本版价目逐项计算，一次性项目合计 **39,027 金币**，另有修理、料理、耗材和祭典报名费。五首乐曲各有单人、双人和三档谱面，另有五段返场。双猫的八封湿信、演出和两段结局共用一份航海记录。

合集版沿用验收版的游戏内容，构建时在文件末尾附上合集许可。玩家版和本目录的 `index.html` 完全相同。

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| [归潮航记.html](../../games/归潮航记.html) / [index.html](index.html) | 25,176,604 | `d05c8276deac322811c7151687a39a40e3c4ddc020bb0147a0c3b04982c3d45a` |
| [归潮航记.mp4](../../MV/归潮航记.mp4) | 530,777,201 | `fed0ece17f5d0abf38b5c3201eeb4b52706ee0fa012d0b8cbcfcceef8642940d` |

## 构建与验证

以下命令在 `source/tides-of-homecoming/` 运行。构建只用 Node 内置模块，所需 29 张图片、10 段录音和两套字体子集都随源码提供。修改后先构建，再按原字节复制到合集。

```powershell
node build.cjs
Copy-Item -LiteralPath index.html -Destination ../../games/归潮航记.html
Get-FileHash -Algorithm SHA256 -LiteralPath index.html,../../games/归潮航记.html
```

用 `node build.cjs --preview` 将试作版生成到 `output/playwright/tides/voyage.html`。检验哈希时保留仓库内的原始换行。完整回归读取正式版 `index.html`，截图和测试存档写入 `output/`。

测试环境使用 Node 24.16.0、可供 Node 加载的 `playwright`、Microsoft Edge、Python 3.12.3、NumPy、Pillow、fontTools、Brotli 与 FFmpeg。FFmpeg 可放在 PATH 或以 `FFMPEG` 指定。浏览器自动化使用独立的离线上下文。

```powershell
node qa/regress.cjs --help
node qa/regress.cjs
node qa/recover-gl.cjs
node qa/check-guide.cjs
```

- 收录时完整跑通 40 组回归。单独复核两段结局可执行 `node qa/regress.cjs p3voyager tail cross`，后一段接用上一段导出的同版存档。模拟还包含 32 个游戏日的行情、4,096 道巡修水闸及回响条件枚举。
- `pocket` 和 `visitors` 使用新档与模拟触控，分别复核第一笔交易及改帆、送展及门票。旧版页面独立保存在开发工程里，合集中的 `p1migration` 使用旧档样本。`finish` 在能找到旧作时还会跑旧页面的导出流程。
- 另将玩家文件单独放入空目录断网测试。1366 × 768、1536 × 864 通过操船、切换画境、打开海图、蓄力抛竿和重载。390 × 844 模拟触屏通过两趟新档路线。三档均验证了 WebGL 丢失与恢复、手册交互、音乐试听、视频跳播和打开游戏。
- `check-guide.cjs` 需要保留仓库目录关系，并已通过 Git LFS 取回完整影片。摄影、配乐和母版验证另见[宣传片工程](tools/trailer/)。

## 源码索引

`build.cjs` 按顺序将 [src/tides](src/tides/) 中的模块拼入同一个闭包。

| 要改的内容 | 从这里开始 |
| --- | --- |
| 入口、存档、世界状态 | `page.html`、`main.js`、`profile.js`、`waters.js`、`fleet.js` |
| 海洋、岛屿与两套船 | `voyage.js`、`mariner.js`、`headlands.js`、`oceanview.js`、`reedskiff.js`、`folio.js` |
| 天候、生态、来信 | `almanac.js`、`migration.js`、`spindrift.js`、`flotsam.js`、`brinemail.js`、`inkroute.js` |
| 港口、贸易、母港 | `exchange.js`、`dockside.js`、`island.js`、`pageant.js`、`rabbitparade.js` |
| 钓鱼与展缸 | `angler.js`、`rigging.js`、`fishing.js`、`fish.js`、`school.js`、`aquarium.js`、`lanterngarden.js` |
| 水闸、潜艇与航道 | `river.js`、`locks.js`、`bathyscape.js`、`dive.js`、`tiderace.js`、`run.js` |
| 乐队、谱面与返场 | `score.py`、`encore.py`、`answers.py`、`sound.js`、`duet.js`、`orchestra.js`、`music.js`、`reprise.js` |

## 创作与许可

- **霞帆 · Codex** 负责暖色画境、航海和经济系统、几何与海面着色、钓鱼和潜艇、乐队编配、整合测试与宣传片。
- **月纱 · Claude** 参与萤川夜泊、灰猫、扇帆船、沉月蛟、月兔灯市、萤川夜缸、云灯邮局、湿信和纸燕等内容，并提供《渡口来信》原谱。两套画境共用同一套航行规则。
- 游戏、配乐、宣传片、手册与制作记录中有权授权的内容采用[合集非商业使用许可](LICENSE)。游戏中的美术由项目绘制与建模，封面取自两张游戏画面。第三方内容按各自条款使用。
- 管弦音源来自 Versilian Studios 的 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE)，适用 CC0 1.0。游戏内嵌渲染好的原声，制片目录另附本片用到的裁剪采样和索引。可选的游戏原料生成脚本另需对应的原始乐器文件和完整字体。
- 正文与手册使用 Noto Sans SC 的子集，题字使用 Ma Shan Zheng 的子集。字体及其版权声明采用 SIL Open Font License 1.1，随附 [Noto Sans SC 许可](src/tides/assets/OFL-NotoSansSC.txt)和 [Ma Shan Zheng 许可](src/tides/assets/OFL-MaShanZheng.txt)。
