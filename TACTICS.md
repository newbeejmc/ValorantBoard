# 范围、视野与推演

## 如何复现一套战术

1. 选择源工重镇，用同一个阵营放下炼狱和捷风。选炼狱 E，在落点按住鼠标，虚线表示施放距离，红色代表超距。只有当前步骤有唯一匹配阵营和英雄时才显示该圈。允许放下超距标注以便讲解。
2. 选移动工具，按 Shift 从捷风向外拖动改变朝向，或直接选「朝向」。重叠时优先移动棋子，按 Alt 拖动下层标注。视野默认为 103°，显示距离 35 m 是绘图设置，可在视角设置调整。
3. 设置第一步 2 秒，复制到下一步，再拖动原有棋子。播放会在 2 秒内直线移动并沿最短角度转身。最后一步的时长控制停留时间。拖动时间条暂停预览，点击「编辑本步」返回原始关键帧。支持 0.25–2 倍速、循环、0.25–90 秒单步时长。
4. 导出 JSON 保存朝向、对象标识、技能和各步时长。旧文件没有标识时，按阵营、英雄及同名出现顺序匹配。请复制步骤后移动同一棋子，删除再添加会创建新对象。

## 范围与限制

- 内置地图以 1440 × 1440 绘图单位为基准。每米对应原图宽度 × 地图坐标倍率 × 100。按米标注的圆形通过拖动移动落点，矩形由拖动方向确定，铁臂 E 按距离在有效区间内伸缩。尺寸来自下表，包含条目中的近似值。迷核 X 从起点向拖动方向展开 60° 扇形，内置地图固定半径 40 m。旧版迷核 X 的两端点决定扇形朝向。自定义底图按拖动长度示意半径。
- 视野在地图原始坐标内以 81 条射线检测底图透明区、烟雾圆及可遮挡视线的技能墙。底图是二维雷达图，无法精确判断门、箱子、高低差、穿墙或特殊地形。烟内视野按完全遮挡近似。自定义地图没有墙体数据。
- 每个技能从放置步骤开始计时。有时长的效果在连续复制时累计时间，到期隐藏。编辑态保留标注。没有设定时长的技能按步骤显示，删除或不再复制后消失。没有计算投射飞行、启动前摇、持续伤害、寻路和碰撞。技能覆盖图不裁切墙体，侦测半径为上限。
- 数据核对日期为 2026-12-29。横向视角参考 [103° 说明](https://www.esportstales.com/valorant/how-to-increase-fps-video-settings)。圆形列为作用半径，条形列为长 × 宽。空白项未建模。

| 技能 | 范围 | 施放距离 | 播放时长 | 参数来源 |
| --- | --- | --- | --- | --- |
| 盖可C | 6.2 m，内圈 5.5 m | — | — | [Mosh Pit](https://wiki.playvalorant.com/en-us/Mosh_Pit) |
| 黑梦Q | 6.58 m | — | — | [Seize](https://wiki.playvalorant.com/en-us/Seize) |
| 黑梦E | 30 m，侦测上限 | — | 1.5 s | [Haunt](https://wiki.playvalorant.com/en-us/Haunt) |
| 钛狐Q | 5.25 m，内圈 1.25 m | — | — | [Special Delivery](https://wiki.playvalorant.com/en-us/Special_Delivery) |
| 钛狐E | 4.5 m，内圈 2.5 m | 45 m | — | [Guided Salvo](https://wiki.playvalorant.com/en-us/Guided_Salvo) |
| K/OC | 4 m，内圈 1 m | — | 4 s | [FRAG-ment](https://wiki.playvalorant.com/en-us/FRAG-ment) |
| K/OE | 15 m | — | — | [ZERO-point](https://wiki.playvalorant.com/en-us/ZERO-point) |
| K/OX | 42.5 m，脉冲 | — | 12 s | [NULL-cmd](https://wiki.playvalorant.com/en-us/NULL-cmd) |
| 斯凯C | 18 m | — | — | [Regrowth](https://wiki.playvalorant.com/en-us/Regrowth) |
| 猎枭Q | 4 m，内圈 1.5 m | — | — | [Shock Bolt](https://wiki.playvalorant.com/en-us/Shock_Bolt) |
| 猎枭E | 30 m，侦测上限 | — | — | [Recon Bolt](https://wiki.playvalorant.com/en-us/Recon_Bolt) |
| 钢锁E | 6.5 m | — | — | [GravNet](https://wiki.playvalorant.com/en-us/GravNet) |
| 尚勃勒E | 18 m，传送锚点 | — | — | [Rendezvous](https://wiki.playvalorant.com/en-us/Rendezvous) |
| 尚勃勒C | 10 m，搜索 | 12 m | — | [Trademark](https://wiki.playvalorant.com/en-us/Trademark) |
| 零Q | 3.72 m | — | 7.25 s | [Cyber Cage](https://wiki.playvalorant.com/en-us/Cyber_Cage) |
| 奇乐C | 4.5 m | — | 5 s | [Nanoswarm](https://wiki.playvalorant.com/en-us/Nanoswarm) |
| 奇乐Q | 5.5 m，侦测 | 10 m | — | [Alarmbot](https://wiki.playvalorant.com/en-us/Alarmbot) |
| 奇乐X | 32.5 m | — | — | [Lockdown](https://wiki.playvalorant.com/en-us/Lockdown) |
| 维斯C | 6.25 m | — | — | [Razorvine](https://wiki.playvalorant.com/en-us/Razorvine) |
| 维斯X | 28 m | — | — | [Steel Garden](https://wiki.playvalorant.com/en-us/Steel_Garden) |
| 禁灭E | 18 m | 7 m | — | [Interceptor](https://wiki.playvalorant.com/en-us/Interceptor) |
| 禁灭Q | 6.58 m | — | — | [Chokehold](https://wiki.playvalorant.com/en-us/Chokehold) |
| 雷兹Q | 5 m，内圈 2 m | — | — | [Blast Pack](https://wiki.playvalorant.com/en-us/Blast_Pack) |
| 雷兹E | 5.5 m，内圈 2.5 m，主雷 | — | — | [Paint Shells](https://wiki.playvalorant.com/en-us/Paint_Shells) |
| 不死鸟Q | 4.5 m | — | 4 s | [Hot Hands](https://wiki.playvalorant.com/en-us/Hot_Hands) |
| 霓虹Q | 5 m | — | — | [Relay Bolt](https://wiki.playvalorant.com/en-us/Relay_Bolt) |
| 幻棱C | 6 m | — | — | [Saturate](https://wiki.playvalorant.com/en-us/Saturate) |
| 捷风C | 3.35 m | — | 2.5 s | [Cloudburst](https://wiki.playvalorant.com/en-us/Cloudburst) |
| 迷核C | 5.5 m | — | — | [M-pulse](https://wiki.playvalorant.com/en-us/M-pulse) |
| 迷核X | 半径 40 m，夹角 60° | — | — | [Bassquake](https://wiki.playvalorant.com/en-us/Bassquake) |
| 迷核E | 4.72 m | 55.5 m | 16.75 s | [Waveform](https://wiki.playvalorant.com/en-us/Waveform) |
| 海神C | 6 m | — | — | [Storm Surge](https://wiki.playvalorant.com/en-us/Storm_Surge) |
| 海神E | 4.6 m | 80 m | 19.25 s | [Cove](https://wiki.playvalorant.com/en-us/Cove) |
| 蝰蛇C | 4.5 m | — | 6.5 s | [Snake Bite](https://wiki.playvalorant.com/en-us/Snake_Bite) |
| 蝰蛇Q | 4.5 m | — | — | [Poison Cloud](https://wiki.playvalorant.com/en-us/Poison_Cloud) |
| 蝰蛇X | 9 m，最大包络 | 7.25 m | — | [Viper's Pit](https://wiki.playvalorant.com/en-us/Viper%27s_Pit) |
| 星礈C | 4.75 m | — | — | [Gravity Well](https://wiki.playvalorant.com/en-us/Gravity_Well) |
| 星礈Q | 4.75 m | — | — | [Nova Pulse](https://wiki.playvalorant.com/en-us/Nova_Pulse) |
| 星礈E | 4.75 m | — | 14.25 s | [Nebula / Dissipate](https://wiki.playvalorant.com/en-us/Nebula_/_Dissipate) |
| 炼狱C | 6 m | — | 12 s | [Stim Beacon](https://wiki.playvalorant.com/en-us/Stim_Beacon) |
| 炼狱Q | 4.5 m | — | 8 s | [Incendiary](https://wiki.playvalorant.com/en-us/Incendiary) |
| 炼狱E | 4.15 m | 55 m | 19.25 s | [Sky Smoke](https://wiki.playvalorant.com/en-us/Sky_Smoke) |
| 炼狱X | 9 m，全尺寸 | 60 m | 3 s | [Orbital Strike](https://wiki.playvalorant.com/en-us/Orbital_Strike) |
| 暮蝶Q | 4 m | — | — | [Meddle](https://wiki.playvalorant.com/en-us/Meddle) |
| 暮蝶E | 4 m，存活 | 60 m | 14 s | [Ruse](https://wiki.playvalorant.com/en-us/Ruse) |
| 幽影E | 4.1 m | 80 m | 15 s | [Dark Cover](https://wiki.playvalorant.com/en-us/Dark_Cover) |
| 贤者C | 10.4 × 1.5 m | — | — | [Barrier Orb](https://wiki.playvalorant.com/en-us/Barrier_Orb) |
| 铁臂E | 8–56 × 8 m，起点前移 8 m | — | — | [Fault Line](https://wiki.playvalorant.com/en-us/Fault_Line) |
| 铁臂X | 32 × 18 m，起点前移 8 m | — | — | [Rolling Thunder](https://wiki.playvalorant.com/en-us/Rolling_Thunder) |
| 铁臂C | 10 × 6 m | — | — | [Aftershock](https://wiki.playvalorant.com/en-us/Aftershock) |
| 猎枭X | 66 × 3.52 m | — | — | [Hunter's Fury](https://wiki.playvalorant.com/en-us/Hunter%27s_Fury) |
| 海神X | 34 × 21 m，起点前移 8 m | — | — | [Reckoning](https://wiki.playvalorant.com/en-us/Reckoning) |
| 盖可E | 侦测上限45 m | — | — | [Dizzy](https://wiki.playvalorant.com/en-us/Dizzy) |
| 盖可X | 扑击5 m | — | — | [Thrash](https://wiki.playvalorant.com/en-us/Thrash) |
| 斯凯Q | 扑击3.5 m | — | — | [Trailblazer](https://wiki.playvalorant.com/en-us/Trailblazer) |
| 禁灭C | 传送30 m | 20 m | — | [Crosscut](https://wiki.playvalorant.com/en-us/Crosscut) |
| 雷兹C | 6，内圈2 m | — | — | [Boom Bot](https://wiki.playvalorant.com/en-us/Boom_Bot) |
| 雷兹X | 7，内圈4 m | — | — | [Showstopper](https://wiki.playvalorant.com/en-us/Showstopper) |
| 夜露E | 侦测4 m | — | — | [Gatecrash](https://wiki.playvalorant.com/en-us/Gatecrash) |
| 黑梦X | 40×20 m | — | — | [Nightfall](https://wiki.playvalorant.com/en-us/Nightfall) |
| 钛狐X | 32×12 m | 52.5 m | — | [Armageddon](https://wiki.playvalorant.com/en-us/Armageddon) |
| 壹决X | 36×15 m | — | — | [Kill Contract](https://wiki.playvalorant.com/en-us/Kill_Contract) |
| 幻棱X | 36×13.5，前移3 m | — | — | [Convergent Paths](https://wiki.playvalorant.com/en-us/Convergent_Paths) |
| 幽影Q | 25×8.6 m | — | — | [Paranoia](https://wiki.playvalorant.com/en-us/Paranoia) |
| 壹决Q | 34.875×6 m | — | — | [Undercut](https://wiki.playvalorant.com/en-us/Undercut) |
| 钢锁Q | 9×8 m | — | — | [Sonic Sensor](https://wiki.playvalorant.com/en-us/Sonic_Sensor) |
| 维斯Q | 1–12×1 m | 15 m | 6 s | [Shear](https://wiki.playvalorant.com/en-us/Shear) |
| 奇乐E | 100°，半径示意 | 4.5 m | — | [Turret](https://wiki.playvalorant.com/en-us/Turret) |
| 霓虹C | 前45、后1.5、间距3.5 m | — | 4 s | [Fast Lane](https://wiki.playvalorant.com/en-us/Fast_Lane) |
| 星礈X | 全图直线 | — | 21 s | [Cosmic Divide](https://wiki.playvalorant.com/en-us/Cosmic_Divide) |
| 不死鸟C | 1–21 m | — | 8 s | [Blaze](https://wiki.playvalorant.com/en-us/Blaze) |
| 蝰蛇E | 60 m | — | — | [Toxic Screen](https://wiki.playvalorant.com/en-us/Toxic_Screen) |
| 钢锁C | 四臂各10 m | — | 30 s | [Barrier Mesh](https://wiki.playvalorant.com/en-us/Barrier_Mesh) |
| 零C | 最长15 m | 20 m | — | [Trapwire](https://wiki.playvalorant.com/en-us/Trapwire) |
| 捷风E | 基础11 m | — | — | [Tailwind](https://wiki.playvalorant.com/en-us/Tailwind) |
| 幽影C | 落点 | 15 m | — | [Shrouded Step](https://wiki.playvalorant.com/en-us/Shrouded_Step) |
| 芮娜E | 位移示意 | — | 1.5 s | [Dismiss](https://wiki.playvalorant.com/en-us/Dismiss) |
| 不死鸟X | 回归点 | — | 10 s | [Run It Back](https://wiki.playvalorant.com/en-us/Run_It_Back) |
| 铁臂Q | 落点 | 35 m | — | [Flashpoint](https://wiki.playvalorant.com/en-us/Flashpoint) |
| 零E | 落点 | 20 m | — | [Spycam](https://wiki.playvalorant.com/en-us/Spycam) |
| 零X | 遗体 | 18 m | — | [Neural Theft](https://wiki.playvalorant.com/en-us/Neural_Theft) |
| 维斯E | 落点 | 20 m | — | [Arc Rose](https://wiki.playvalorant.com/en-us/Arc_Rose) |
| 贤者X | 遗体 | 12 m | — | [Resurrection](https://wiki.playvalorant.com/en-us/Resurrection) |
| 芮娜C | 落点 | 10 m | 1.6 s | [Leer](https://wiki.playvalorant.com/en-us/Leer) |
| 斯凯E | 按飞速估计36 m | — | 2 s | [Guiding Light](https://wiki.playvalorant.com/en-us/Guiding_Light) |
| 遐思X | 轨迹示意 | — | 6 s | [Hush](https://wiki.playvalorant.com/en-us/Hush) |

## 特殊操作

- 霓虹 C 从站位拖向目标。白点为起点，菱形为通道尽头。双墙按中心射线遇到底图透明区截断，可能与游戏的立体碰撞不同。
- 星礈 X 单击确定锚点，移动预览，再单击定向。也可以拖动一次完成。右键或 Esc 取消。
- 不死鸟 C、海神 Q、斯凯 E、遐思 X 可点击后跟随鼠标，再次点击完成。实线为墙体，虚线为飞行路径。遐思 X 仅示意引导轨迹。雷兹 C/X、斯凯 Q、盖可 X 标注最终作用区域。
- 颜色为人工选取的英雄代表色，阵营仍由棋子表示。技能提示中标明示意的项目不用于精确测距。闪光、治疗等图标表示作用点，不推算实际命中。自定义底图无真实比例。

## 轨迹与反弹

- [雷击箭](https://wiki.playvalorant.com/en-us/Shock_Bolt) 和 [寻敌箭](https://wiki.playvalorant.com/en-us/Recon_Bolt) 从当前步骤己方猎枭的位置发射。先放置棋子，选 Q 或 E，移动鼠标实时瞄准，右键循环 0 → 1 → 2 → 0 次反弹，左键发射，Esc 取消。鼠标与棋子的距离决定总路程。多名己方猎枭时先点选发射者。
- [钛狐 Q](https://wiki.playvalorant.com/en-us/Special_Delivery) 可选 0、1 次。按下确定起点，拖动决定初始方向和总路程，松手确认。直接点击只标记落点。
- [霓虹 Q](https://wiki.playvalorant.com/en-us/Relay_Bolt) 反弹后在两处画出震荡范围。[钢锁 X](https://wiki.playvalorant.com/en-us/Annihilation) 最多反弹一次，总长上限 40 m，路径半径 3 m，终点半径 6.5 m。[夜露 Q](https://wiki.playvalorant.com/en-us/Blindside) 示意碰墙后的闪光位置。白环表示折返点。遇到下一面墙且次数用尽时，轨迹在该处停止。
- [捷风 C](https://wiki.playvalorant.com/en-us/Cloudburst)、[黑梦 C](https://wiki.playvalorant.com/en-us/Prowler)、[猎枭 C](https://wiki.playvalorant.com/en-us/Owl_Drone)、[钛狐 C](https://wiki.playvalorant.com/en-us/Stealth_Drone)、[斯凯 Q](https://wiki.playvalorant.com/en-us/Trailblazer)、[盖可 X](https://wiki.playvalorant.com/en-us/Thrash) 可按住拖动，或点击起点后移动鼠标，再点击确认。按 Esc 或右键取消。黑梦按无追踪时的初始速度和搜索时间估算 25 m。引导轨迹由用户规划，未模拟自动追敌与避障。
- 反弹根据二维雷达透明边界和邻域墙面方向估算。拖动距离代替蓄力与抛物线，无法识别高度、箱顶、地面反弹和动态掩体。自定义图仅画直线。移动已保存的轨迹会整体平移，改变发射点后请重新瞄准。
