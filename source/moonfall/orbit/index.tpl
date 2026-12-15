<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="dark"><meta name="theme-color" content="#06090e">
<title>泊月 · MOONFALL 3D · v1.2.3</title>
__ICON__
<style>__STYLE__</style></head>
<body>
<svg style="display:none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>__ICONS__
<symbol id="i-radar" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12 18 4"/></symbol>
<symbol id="i-box" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 12h4l2-4 3 8 3-6 2 2h4"/></symbol>
<symbol id="i-lab" viewBox="0 0 24 24"><path d="M8 3h8M10 3v6l-6.1 9q-1.4 3 1.8 3h12.6q3.2 0 1.8-3L14 9V3M8 13h8"/></symbol>
<symbol id="i-cam" viewBox="0 0 24 24"><rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="m16 10 5-3v10l-5-3"/></symbol>
<symbol id="i-map" viewBox="0 0 24 24"><path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/></symbol>
<symbol id="i-cockpit" viewBox="0 0 24 24"><path d="M3 18 2 8q10-6 20 0l-1 10q-9-3-18 0ZM12 6v10"/></symbol>
<symbol id="i-save" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></symbol>
<symbol id="i-open" viewBox="0 0 24 24"><path d="M3 18V4h7l2 3h8v3M3 19h16l3-9H6z"/></symbol>
<symbol id="i-eye" viewBox="0 0 24 24"><path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/></symbol>
<symbol id="i-skip" viewBox="0 0 24 24"><path d="M5 5v14l11-7ZM19 5v14"/></symbol>
<symbol id="i-route" viewBox="0 0 24 24"><path d="M5 20h10a4 4 0 1 0 0-8H9a4 4 0 1 1 0-8h8"/><circle cx="4" cy="20" r="1.5"/><circle cx="18" cy="4" r="1.5"/></symbol>
<symbol id="i-pilot" viewBox="0 0 24 24"><path d="M3 18h18v3H3zM9 11h6v7H9ZM12 11V7"/><circle cx="12" cy="5" r="2.8"/></symbol>
<symbol id="i-more" viewBox="0 0 24 24"><path d="M5 12h1m5.5 0h1m5.5 0h1" stroke-width="3.2"/></symbol>
</defs></svg>
<div id="orbit" inert>
 <header>
   <div class="brand" role="button" id="home" tabindex="0" title="返回主菜单" aria-label="返回主菜单">__LOGO__<strong>泊月</strong><span>MOONFALL</span></div>
   <button id="destination" title="选择任务" aria-haspopup="dialog">@moon <i id="number">01</i><span id="mission">曙光基地</span>@down</button>
   <nav><button id="tourEnter" aria-label="环月巡游" title="环月巡游（T）">@orbit <span>环月巡游</span></button><button id="quickTrials" title="接管挑战" aria-label="接管挑战">@joy <span>接管挑战</span></button><button id="experiments" aria-label="实验舱" title="断推窗口与一米之差">@lab <span>实验舱</span></button><button id="records" aria-label="飞行记录" title="飞行记录与回放（B）">@box <span>飞行记录</span></button><div class="divider"></div><button id="displayGear" class="square" aria-label="画质设置" title="画质设置">@settings</button><button id="audio" class="square" title="开启声音" aria-label="开启声音">@muted</button><button id="instructions" class="square" title="飞行手册（?）" aria-label="飞行手册">@book</button><button id="fullscreen" class="square" title="全屏" aria-label="全屏">@full</button></nav>
 </header>
 <main id="glass" aria-label="三维月面飞行区">
  <canvas id="space" aria-label="飞行场景。拖动可环绕飞船，滚轮缩放。"></canvas>
  <div class="shade"></div><canvas id="overlay" aria-hidden="true"></canvas>
  <div id="loading"><div class="spinner"></div><span>正在构建月面地形…</span></div>
  <div id="readouts" class="hud">
   <div class="high"><label>@alt 离地净空</label><div><b id="gap">—</b><small>m</small></div></div>
   <div><label>@v 垂直速度</label><div><b id="fall">—</b><small>m/s</small></div></div>
   <div><label>@x 水平速度</label><div><b id="cross">—</b><small>m/s</small></div></div>
   <div class="slope"><label>@angle 倾角</label><div><b id="lean">—</b><small>°</small></div></div>
  </div>
  <aside class="hud"><canvas id="radar" aria-label="北向上，橙色为着陆台，白色为飞船"></canvas>
   <div class="range"><span>距平台</span><strong id="range">—</strong></div>
   <div class="meter"><label>燃料<b id="fuel">—</b></label><div><i id="fuelBar"></i></div></div>
   <div class="meter"><label>推力<b id="throttle">—</b></label><div><i id="throttleBar"></i></div></div>
  </aside>
  <button id="teach" hidden>@book 新手试飞</button>
  <div id="callout" role="status" hidden></div>
  <div id="lesson" hidden></div>
  <div id="sticks" hidden><div class="dpad"><button data-bit="4" aria-label="向北">@v</button><button data-bit="1" aria-label="向西">@v</button><button data-bit="8" aria-label="向南">@v</button><button data-bit="2" aria-label="向东">@v</button></div><div class="thrust"><button data-bit="16">@v <span>上升</span></button><button data-bit="32">@v 下降</button></div></div>
  <div id="cameraRow">
   <div class="views glassPanel" role="group" aria-label="视角"><button data-cam="0" aria-label="跟飞" aria-pressed="true" title="跟飞 · 拖动环绕，滚轮缩放（1）">@cam <span>跟飞</span></button><button data-cam="1" aria-label="舷窗" aria-pressed="false" title="前向导航镜头（2）">@cockpit <span>舷窗</span></button><button data-cam="2" aria-label="俯视" aria-pressed="false" title="正上方着陆视角（3）">@map <span>俯视</span></button></div>
   <button id="center" hidden class="glassPanel" title="恢复默认视角">@back 复位</button>
   <div class="spacer"></div><button id="ghost" hidden class="glassPanel" aria-pressed="true" title="上一条分支的同期位置">@route <span>对照航迹</span></button>
   <button id="hints" class="glassPanel" aria-pressed="true" title="切换预测航迹（H）">@route <span>预测航迹</span></button><button id="clean" class="glassPanel square" title="纯净画面（P）" aria-label="纯净画面">@eye</button>
  </div>
  <section id="tourRoot" hidden aria-label="环月巡游模式">
    <div id="tourRead"><label id="heightLabel">离地高度</label><b id="altTour"></b><label id="speedLabel">巡游速度</label><b id="speedTour"></b></div>
    <div id="tourCompass"><span id="heading"></span><div id="tape"><i></i></div><small id="coords"></small></div>
    <button id="miniMap" title="打开全月地图" aria-label="打开全月地图"><canvas id="flightMap"></canvas><span id="sector"></span></button>
    <button id="nextSight" title="在地图中定位附近地点" hidden><i id="sightArrow">@x</i><span id="sightDistance"></span></button>
    <div id="discovery" role="status" hidden><small id="discoveryCount"></small><strong id="discoveryTitle"></strong></div>
    <div id="flightActions"><button id="deploy" title="辅助下降">@alt <span id="deployLabel">辅助下降</span></button>
    <button id="resumeOrbit" title="升空返航" hidden>@orbit 升空返航</button></div>
    <div id="tourNote" role="status" hidden></div>
    <div id="touchTour"><div><button data-tour-key="left" aria-label="左转">@x</button><button data-tour-key="right" aria-label="右转">@x</button></div><div id="nearMotion" hidden><button data-tour-key="faster" aria-label="前进" title="前进">@play</button><button data-tour-key="slower" aria-label="后退" title="后退">@play</button></div><div><button data-tour-key="rise" aria-label="升高">@v</button><button data-tour-key="sink" aria-label="降低">@v</button></div></div>
    <div id="tourCams"><div class="glassPanel views" role="group" aria-label="巡游视角"><button data-view="0" aria-label="跟飞" aria-pressed="true">@cam <span>跟飞</span></button><button data-view="1" aria-label="舷窗">@cockpit <span>舷窗</span></button><button data-view="2" aria-label="俯视">@map <span>俯视</span></button></div>
    <button class="glassPanel" id="tourHome" hidden title="重置镜头" aria-label="重置镜头">@back</button><div class="spacer"></div>
    <button class="glassPanel" id="sunSwitch" title="切换光照">@sun <span>晨光</span></button><button class="glassPanel" id="tourClean" aria-label="纯净画面" title="纯净画面（P）">@eye</button></div>
  </section>
  <section id="groundHUD" hidden aria-label="月面勘察">
    <div id="odometer"><b id="campName"></b><small id="campLocation"></small><strong id="groundSpeed"></strong><span>航程　<b id="groundMileage"></b></span><span id="campSave"></span></div>
    <div id="groundRadar"><canvas id="campMap" width="248" height="248"></canvas><span id="groundBearing"></span></div>
    <div id="proximity" hidden role="status"></div>
    <div id="groundEvent" hidden role="status"></div>
    <div id="driveSticks"><div><button data-drive="left" aria-label="左转">@x</button><button data-drive="right" aria-label="右转">@x</button></div>
    <div id="climbKeys" hidden><button data-drive="up" title="升高" aria-label="升高">@v</button><button data-drive="down" title="降低" aria-label="降低">@v</button></div>
    <div><button data-drive="brake" aria-label="刹车">@pause</button><button data-drive="reverse" aria-label="倒车">@v</button><button data-drive="forward" aria-label="前进">@v</button></div></div>
  </section>
  <button id="unclean" class="glassPanel" hidden>@eye 返回座舱</button>
  <div id="report" class="panel" hidden><div class="dialogHead"><div class="overline" id="flightTag"></div><button class="square" id="dismiss" aria-label="收起结果">@close</button></div><h2 id="outcome"></h2><p id="why"></p><div id="numbers" class="stats"></div><div class="actions"><button id="review">@box 飞行复盘</button><button id="continue" class="mainButton"></button></div><button id="landDrive" hidden>@joy 部署观测车</button></div>
 </main>
 <section id="groundDeck" hidden aria-label="观测车控制">
   <div class="gearRow" id="pilotRow" hidden>@alt <span id="airPhase"></span></div>
   <div class="gearRow" id="toolsRow"><div id="toolsR" class="segmented"><button data-prop="0" title="标旗（1）">标旗</button><button data-prop="1" title="信标（2）">信标</button><button data-prop="2" title="天线（3）">天线</button></div>
   <button id="addDevice" class="mainButton" title="布设设备（F）">@plus 布设</button><button id="removeDevice" title="回收附近设备（X）">@minus 回收</button><small id="groundCount"></small></div>
   <div class="gearRow"><button id="roverCam" title="切换跟随与俯视（C）" aria-label="切换观察视角">@map <span id="roverCamLabel">俯视</span></button>
   <button id="groundPhoto" title="拍照（J）" aria-label="拍照">@cam</button>
   <button id="groundClean" title="隐藏仪表（P）" aria-label="隐藏仪表">@eye</button>
   <button id="board" title="切换飞船和观测车">@orbit <span id="switchLabel">登船起飞</span></button>
   <button id="returnOrbit" title="升空返航" aria-label="返回环月巡游">@exit</button></div>
 </section>
 <section id="tourDeck" aria-label="巡游控制" hidden>
   <div class="tourLine"><button id="openMap" aria-label="全月地图" title="全月地图">@map 全月地图</button><button id="pathFinder" title="观景航线（N）">@route 航线</button><span id="routeLabel"></span><div class="spacer"></div><button id="tide" aria-pressed="false" title="切换幻想光幕（V）"><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M2 14Q9 13 10 4Q11 13 18 14Q11 15 10 22Q9 15 2 14Z M18 2V10M14 6H22"/></svg>星潮</button><button id="takePhoto" aria-label="保存风景照" title="保存无仪表照片（J）">@cam <span>拍照</span></button><span id="mileage"></span><button id="tourHelp" aria-label="巡游操作" title="巡游操作">@book</button></div>
   <div class="tourKeys"><div id="levelPresets" class="segmented"><button data-h="5">低飞</button><button data-h="45">高空</button><button data-h="2600">全月</button></div>
    <div class="travel"><button id="tourPause" class="mainButton">@pause <span>暂停巡游</span></button><button id="tourExit" title="退出巡游" aria-label="退出巡游">@exit <span>返回</span></button></div>
    <div id="throttleTour"><label for="tourThrottle">速度</label><button id="slower" aria-label="减速" title="减速（S）">@minus</button><input type="range" min="0" max="1000" value="0" id="tourThrottle" aria-label="设定巡游速度" title="设定巡游速度，最左侧为悬停"><button id="faster" aria-label="加速" title="加速（W）">@plus</button></div>
   </div>
 </section>
 <footer>
  <div id="line"><span class="state"><i></i><span id="phase">准备就绪</span></span><time id="time">T+ 00:00.0</time><div class="lineWrap"><div id="notches"></div><input type="range" min="0" max="1" value="0" step="1" disabled id="scrub" title="拖动回看，继续会改写后续飞行" aria-label="回看已飞航程"><div id="events"></div></div><button id="back" title="回退五秒（Z）">@rewind <span>回退 5 秒</span></button></div>
  <div id="controls">
    <div class="modes segmented" role="group" aria-label="驾驶方式"><button data-mode="0" aria-pressed="true" title="自动驾驶（M）">@auto 自动</button><button data-mode="1" aria-pressed="false" title="辅助驾驶：方向控制速度，松手减速缓降">@joy 辅助</button><button data-mode="2" aria-pressed="false" title="手动驾驶：方向控制姿态，按住上升键点火">@pilot 手动</button></div>
    <div class="transport"><button id="reset" title="重置任务（R）" aria-label="重置任务">@back</button><button id="play" class="mainButton">@play <span>开始下降</span><kbd>空格</kbd></button><button id="rate" title="切换速度" aria-label="切换速度">1×</button></div>
    <div class="right"><button id="leaveCourse" title="切换任务" hidden>@moon <span>关卡</span></button><button id="take" hidden>@joy 接管</button><button id="trip" title="切断主发动机 3 秒（F）">@bolt <span>断推 3 秒</span><kbd>F</kbd></button></div>
  </div>
 </footer>
</div>
<section id="titleScreen" hidden aria-label="主菜单">
  <div class="flightMark"><i></i> LUNAR EXPEDITION <span> / </span> v1.2.3</div>
  <div class="menuPrefs"><button id="musicTitle" title="开启声音" aria-label="开启声音">@muted</button><button id="qualityTitle" title="画质设置" aria-label="画质设置">@settings</button><button id="fullTitle" title="切换全屏" aria-label="切换全屏">@full</button></div>
  <div id="launchMenu">
   <h1>泊月</h1><div class="logotype">MOONFALL</div>
   <div class="launchButtons">
     <button id="startLesson"><span>新手试飞</span><small>教练陪飞</small>@skip</button>
     <button id="launchDeck"><span>着陆任务</span>@skip</button>
     <button id="launchTrial"><span>接管挑战</span>@skip</button>
     <button id="launchTrip"><span>环月巡游</span>@skip</button>
     <button id="launchRover"><span>月面观测车</span>@skip</button>
   </div>
  </div>
  <div class="menuFoot"><button id="playFilm">@play 观看短片 <small>00:24</small></button><div><i></i> 曙光基地　<span>01 / 03</span></div></div>
</section>
<section id="reel" hidden aria-label="飞行短片">
 <div id="reelShade"></div>
 <button id="skipFilm">@close 返回菜单</button>
 <div id="chapter"><span id="chapterNo"></span><strong id="chapterName"></strong></div>
 <div id="filmLine"></div>
</section>
<section id="school" hidden aria-label="新手试飞">
 <div class="coachBar"><span>新手试飞</span><span id="stageTag"></span><button id="quitSchool">@exit 退出练习</button></div>
 <div id="trainingRoom"><canvas id="markers"></canvas><div id="coachTelemetry"><small>离地高度</small><b id="schoolAlt"></b><small>松手后偏差</small><b id="schoolErr"></b></div></div>
 <div id="coachPanel">
   <div class="teacher"><strong id="commandText" role="status"></strong><span id="teachReason"></span></div>
   <div id="coachButtons"><button id="schoolReset" aria-label="重试" title="重新开始（R）">@back</button><button id="coachGo" class="mainButton"></button><button id="nextFlight" hidden>挑战第一关 @skip</button></div>
   <div id="learnProgress"></div>
 </div>
</section>
<dialog id="sites" class="panel" aria-labelledby="destTitle"><div class="dialogHead"><h2 id="destTitle">选择任务</h2><button class="square close" aria-label="关闭">@close</button></div>
  <div class="switchSet"><button id="ordinary" aria-pressed="true">@moon 自由飞行</button><button id="setTrials" aria-pressed="false">@joy 接管挑战</button><button id="goTour">@orbit 环月巡游</button></div>
  <div class="list" id="siteList"></div><div id="lessonList" hidden></div>
  <p class="fine" id="trialNotes" hidden>通关条件：亲自修正航线，四脚入台、速度和倾角达标，且落点在绿色目标圈内。</p>
  <div class="bottomLinks"><button class="link" id="classic">@pair 二维经典版</button><button class="link" id="teachMenu">@book 新手试飞</button></div>
</dialog>
<dialog class="panel" id="displayPanel" aria-labelledby="displayTitle"><div class="dialogHead"><h2 id="displayTitle">画质设置</h2><button class="square close" aria-label="关闭">@close</button></div>
 <p id="budgetLabel"></p><div class="displayPick"><button data-display="auto">自动</button><button data-display="lite">流畅</button><button data-display="high">高清</button></div>
 <p class="fine">自动会在持续掉帧时降低渲染负担。流畅模式减少远处细节、动态阴影和粒子，不影响操控、飞行计算和着陆判定。</p></dialog>
<dialog class="panel" id="moonMap" aria-labelledby="atlasTitle"><div class="dialogHead"><h2 id="atlasTitle">全月地图</h2><button class="square close" aria-label="关闭">@close</button></div>
 <nav id="atlasTabs"><button data-page="map">@map 航图</button><button data-page="paths">@route 航线</button><button data-page="album">@cam 图鉴 <small id="albumCount"></small></button></nav>
 <div id="atlasBox"><canvas id="globalMap" aria-label="点击月球地图上的任意位置选择目的地"></canvas></div>
 <div id="navigationPanel"><div id="places"></div><div id="navSummary"><strong id="spotName"></strong><span id="spotPos"></span></div>
 <p id="fieldNote"></p>
 <div class="actions"><button id="warp">@skip 直接前往</button><button id="setCourse" class="mainButton">@route 自动飞往</button><button id="landHere">@route 飞往着陆</button></div>
 </div>
 <section id="pathPanel" hidden><div id="paths"></div>
 <div id="passageTitle"><strong id="pathHeading"></strong><span id="pathData"></span></div>
 <p id="pathNames"></p><div class="actions"><button id="takeHelm" hidden>@joy 自由飞行</button><button class="mainButton" id="depart">@play 从起点出发</button></div></section>
 <section id="campGroup" hidden><strong>勘察区</strong><div id="campList"></div></section>
 <section id="albumPanel" hidden></section>
 <p class="credit">月面影像与高程：NASA’s Scientific Visualization Studio · Ernie Wright · LRO / LROC / LOLA，CGI Moon Kit #4720。已降采样并增强地形和光照。</p></dialog>
<dialog class="panel" id="howTour" aria-labelledby="tourTitle"><div class="dialogHead"><h2 id="tourTitle">环月巡游</h2><button class="square close" aria-label="关闭">@close</button></div>
 <p>飞船沿球面前进，自动保持离地高度，不限燃料和时间。想看地球升起？在全月地图选择「地出观景点」，直接前往后沿当前航向加速。</p>
 <dl><dt>A / D　← / →</dt><dd>左转 / 右转，手动转向会退出导航</dd><dt>W / S</dt><dd>加速 / 减速，松开保持速度</dd><dt>E / Q　↑ / ↓</dt><dd>连续升高 / 降低，松开保持高度</dd><dt>Shift / 空格</dt><dd>按住快速环绕 / 暂停或继续</dd><dt>1 / 2 / 3</dt><dd>跟飞、舷窗、俯视；拖动环顾，滚轮或双指缩放</dd><dt>V / J</dt><dd>切换星潮 / 保存没有仪表的 PNG 风景照</dd><dt>B</dt><dd>辅助下降、停止升降，触地后切换至观测车</dd><dt>N</dt><dd>观景航线与图鉴</dd><dt>G / P / T</dt><dd>全月地图 / 隐藏界面 / 近地返航或退出巡游</dd></dl>
 <p class="fine">「星潮」是东方海、南极和月背的虚构光幕，青辉岭、暮色谷和绛霞湾是游戏中的命名。距观景点 55 千米内、高度不超过 180 千米时自动收入图鉴。速度与高度为观景模式设定值，非轨道力学模拟。近景纹理和光照为艺术处理；经纬度对应月球表面，观景点为区域参考位置。退出后恢复原着陆任务。</p><button id="tourContinue" class="mainButton close">继续巡游</button></dialog>
<dialog id="guide" class="panel" aria-labelledby="helpTitle"><div class="dialogHead"><h2 id="helpTitle">飞行手册</h2><button class="square close" aria-label="关闭">@close</button></div>
  <p>四只支脚都要落在平台内，触地时垂直速度不超过 2 m/s、水平速度不超过 1.25 m/s、倾角不超过 7°。雷达上方为北，白色箭头是飞船，橙圈是平台。</p>
  <div class="guideGrid"><div><h3>驾驶与接管</h3><p><b>自动</b> 控制下降、制动和越岭。按任一方向键即可接管，自动切到辅助模式。</p><p><b>辅助</b> 松手会刹停横移并缓降。虚线表示继续按住的路线，小圆点是此刻松手的预计落点；变绿表示预计能安全着陆。<b>手动</b> 控制倾斜方向，松开会回正；必须按住点火键才能产生推力。</p></div>
  <dl><dt>W A S D</dt><dd>北、西、南、东，方向固定</dd><dt>↑ / ↓</dt><dd>辅助升降 · 手动按 ↑ 点火</dd><dt>空格 / M</dt><dd>开始或暂停 / 切换驾驶</dd><dt>F / Z / R</dt><dd>断推 3 秒 / 回退 5 秒 / 重置</dd><dt>1 / 2 / 3</dt><dd>跟飞 / 舷窗 / 俯视</dd><dt>H / P / B</dt><dd>预测线 / 纯净画面 / 记录</dd></dl></div>
  <h3>新手试飞与环月巡游</h3><p>点左上角「泊月」回到主菜单，可选新手试飞、观看短片。按 T 暂存当前进度，进入不限时的全月飞行。按 G 选观景点，再按 T 返回原任务。画面卡顿时可在顶部「画质设置」选择「流畅」。</p>
  <h3>重新选择结局</h3><p>拖动时间线回看。点击「继续」或「接管」会从这里重新计算，青色标记保留旧分支的位置。飞行记录可导出和重新载入；实验舱能比较不同断推时刻。自救搜索依次尝试单段、两段操作。结果页的「寻找挽救点」则回到更早的时刻，允许撤销手动故障。</p>
  <p class="fine">滚轮缩放，拖动旋转，双击复位。俯视时上北下南。轨迹按当前输入保持不变预测，穿山时也会显示。游戏使用简化三维动力学；地形和平台参与接触计算，建筑及碎石是装饰。各水平轴超出 ±732 m、高度超 720 m 或 150 秒超时即结束。</p>
  <div class="actions"><button id="training">@joy 练习末段接管</button><button class="mainButton close">返回座舱</button></div>
</dialog>
<dialog id="lab" class="panel" aria-labelledby="labTitle"><div class="dialogHead"><h2 id="labTitle">断推窗口</h2><button class="square close" aria-label="关闭">@close</button></div>
  <div class="expTop"><span id="labSite" class="overline"></span><button class="link" id="oldLab">@pair 一米之差 · 经典实验</button></div>
  <p id="protocol"></p>
  <div class="legend"><span class="good">● 软着陆</span><span class="bad">× 未达标</span><span id="skipped" hidden>－ 已断推</span><span class="fine" id="tally"></span></div>
  <div class="spectrum"><canvas id="spectrum" aria-label="沿时间选择断推时刻"></canvas><input type="range" id="when" aria-label="断推时刻" min="0" max="1" value="0" step="1"></div>
  <div class="breaks"><span>0 s</span><span id="duration"></span></div>
  <div class="archiveStrip"><label for="rescueCase">@guard <span id="archiveCount">已复核案例</span></label><select id="rescueCase" aria-label="已复核自救案例"></select><small id="archiveStatus" aria-live="polite"></small></div>
  <div class="selection"><button id="earlier" aria-label="提前四分之一秒">−</button><div><strong id="faultAt"></strong><span id="atAltitude"></span></div><button id="later" aria-label="推迟四分之一秒">+</button></div>
  <div id="match"></div><div id="statusLine"><span id="matchText" role="status"></span><button id="search" class="link">@radar 搜索自救方案</button></div>
  <div id="solution" hidden><p id="solutionText"></p><div id="solutionActions"><button id="twinOpen" class="link">@pair 同步对照</button><button id="watchPlan" class="link">@play 回放自救</button></div></div>
  <div class="actions"><button id="boundary">@skip 下个转折点</button><button id="testFly" class="mainButton">@play 回放这次断推</button></div>
  <div class="fine">飞行结束条件：四脚入台，垂直 ≤ 2 m/s，水平 ≤ 1.25 m/s，倾角 ≤ 7°。</div>
</dialog>
<dialog id="recorder" class="panel" aria-labelledby="boxTitle"><div class="dialogHead"><h2 id="boxTitle">飞行记录</h2><button class="square close" aria-label="关闭">@close</button></div>
 <div id="logList"></div>
 <div id="logView"><div class="legend"><span class="good">净空 m</span><span class="warm">垂直速率 m/s</span><span class="fine">阴影为断推区间</span></div><canvas id="chart" aria-label="飞行净空与垂直速率，拖动可定位到具体时刻"></canvas>
 <input id="cursor" type="range" min="0" max="1" value="0" aria-label="记录时间线"><div id="sample"></div><div id="milestones" role="group" aria-label="飞行事件"></div>
 <div class="actions"><button id="watch">@play 从头回放</button><button id="watchFrom" title="从选中时刻继续回放">@skip 从此回放</button><button id="branch" class="mainButton">@joy 从此接管</button></div></div>
 <div class="files"><button id="import">@open 载入记录</button><button id="export">@save 保存记录</button><button id="csv">@save 遥测 CSV</button><input id="file" type="file" accept=".json,application/json" hidden></div>
 <div class="fine" id="logNote" role="status"></div>
</dialog>
<dialog id="twin" aria-labelledby="twinTitle">
 <div class="twinHead"><h2 id="twinTitle">同步对照</h2><span id="twinSite"></span><div class="spacer"></div><button id="twinMode" title="切换跟飞和俯视">@map <span>俯视</span></button><button class="square close" aria-label="返回实验舱" title="返回实验舱">@close</button></div>
 <div id="twinSpace">
  <div class="side leftSide"><div class="sideHead"><b>A</b>原自动驾驶</div><div class="sideStatus" id="aMode"></div><div class="sideData" id="aData"></div></div>
  <div class="side rightSide"><div class="sideHead"><b>B</b>重启后干预</div><div class="sideStatus" id="bMode"></div><div class="sideData" id="bData"></div></div>
 </div>
 <div class="consoleTwin">
  <div class="duetSummary"><b id="twinSummary" role="status"></b><span id="twinDelta"></span></div>
  <div class="twinTransport"><button class="square" id="twinPrev" title="上一帧" aria-label="上一帧">@stepback</button><button class="square mainButton" id="twinPlay" title="播放或暂停" aria-label="播放或暂停">@pause</button><button class="square" id="twinNext" title="下一帧" aria-label="下一帧">@stepforward</button><output id="twinClock"></output><div class="twinTrack"><span id="twinLocked"></span><span id="twinPulse"></span><input id="twinSeek" type="range" aria-label="同步飞行时刻" step="1"></div><button id="twinSpeed" title="播放倍率" aria-label="播放倍率">自动慢放</button></div>
  <div class="duetTools"><div class="pulseControl"><label id="twinAction" for="pulseLen"></label><input type="range" id="pulseLen" min="0" max="60" step="1" value="0" aria-label="干预时长"><output id="pulseValue" for="pulseLen"></output><button id="optimum" class="square" title="恢复搜索结果" aria-label="恢复搜索结果">@back</button></div>
   <div class="duetJumps"><button id="jumpRestart">@rewind 引擎重启</button><button id="jumpFinish">@skip 触地</button><button id="restartPilot" class="mainButton">@joy 重启时接管</button></div>
  </div>
 </div>
</dialog>
<dialog id="legacy" aria-label="泊月经典版"><iframe title="泊月原版飞行模拟器" id="original"></iframe></dialog>
<dialog id="fallback" class="panel"><h2>三维视图暂不可用</h2><p id="faultInfo"></p><div class="actions"><button onclick="location.reload()">重新加载</button><button id="fallbackClassic" class="mainButton">进入二维经典版</button></div></dialog>
<div hidden><img alt="" id="relief" src="__RELIEF__"><img alt="" id="stars" src="__STARS__"><img alt="" id="earth" src="__EARTH__"></div>
<template id="oldhtml">__OLD__</template>
<script>__CODE__</script>
</body></html>
