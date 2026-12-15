# 泊月 · MOONFALL 3D　v1.2.3

[返回合集](../../README.md) · [玩家版](../../games/泊月.html) · [预告片](../../MV/泊月.mp4) · [制作记录](../../提示词/泊月.md)

![游戏实拍](title.jpg)

打开 `index.html` 即可开始。声音默认关闭，点主菜单的扬声器开启。进度保存在当前浏览器中，在线和离线进度不一定互通。

## 第一次飞行

- **新手试飞**：按提示依次按住 W、D，最后松开方向键，按空格辅助着陆。触屏可用画面上的按钮。
- **环月巡游**：W / S 调速，A / D 转向，Q 下降，E 上升。按 3 俯视，按 1 恢复跟飞。V 切换虚构的「星潮」，J 拍照。
- **从飞船换到观测车**：按 B 辅助下降，停稳后再按 B 下车。W / S 前进倒车，A / D 转向，空格刹车。1 / 2 / 3 选择设备，F 布设，X 回收。按 B 登船悬停，按 T 升空返航。
- **着陆挑战**：在发动机短暂停机后接管飞船，也可以在实验舱比较两次操纵的轨迹。

![驾驶观测车布设设备](rover.jpg)

## 从源码构建

在本目录使用 Python 3.12 运行 `python build.py`，只需标准库。生成的 `index.html` 包含游戏所需的脚本、样式、纹理和二维版，不需要网络服务。

| 路径 | 作用 |
| --- | --- |
| [orbit/sim.js](orbit/sim.js) · [orbit/record.js](orbit/record.js) | 120 Hz 飞行模拟、指令回放 |
| [orbit/tour.js](orbit/tour.js) · [orbit/sortie.js](orbit/sortie.js) | 球面巡游、近地飞行与换乘 |
| [orbit/ground.js](orbit/ground.js) · [orbit/surface.js](orbit/surface.js) | 驾驶碰撞、月面渲染和轮印 |
| [src](src/) · [build_classic.py](build_classic.py) | 二维版源码与构建 |
| [checks](checks/) | 构建用的飞行案例和核心回归测试 |

修改飞行算法后，用 Node.js 24 运行 `node checks/all.cjs`，重新计算救援案例、测试导航和碰撞并构建。测试产生的报告写在 checks 目录中。

向合集发布时，先核对随包的 LICENSE 与根目录一致，再构建并将 index.html 原样复制为 ../../games/泊月.html。公开副本在 HTML 注释中附上许可，玩法与 v1.2.3 相同。此版本改善了月球向阳面的地面和低空曝光，保留连续换乘和车辙。宣传片是 60 秒独立实机剪辑，含后期字幕、光迹与配乐，游戏内短片为另一作品。

可选浏览器测试需要 Node.js 能加载 Playwright 并安装 Edge。在临时工程副本中先执行上述核心回归，再运行：

~~~text
node checks/rover.cjs
node checks/browser.cjs
node checks/detail.cjs
node checks/perf.cjs index.html perf.json --tide
~~~

## 来源与许可

- 月面影像与高程：[NASA's Scientific Visualization Studio — CGI Moon Kit #4720](https://svs.gsfc.nasa.gov/4720/)，Ernie Wright；LRO / LROC / LOLA。[数据处理](orbit/prepare_globe.py)。地形起伏经过增强，近地细节和光效为游戏表现，不用于测绘。
- three 0.180.0、lucide-static 0.544.0 与其中的 Feather 部分：[原始许可与版权声明](orbit/vendor/LICENSES.txt)，已内嵌进游戏。再分发时请保留。
- 本项目适用[非商业使用许可](LICENSE)，不替代第三方条款，也不表示 NASA 参与或认可本游戏。
