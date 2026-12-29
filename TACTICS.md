# 范围、视野与推演

## 如何复现一套战术

1. 选择源工重镇，用同一个阵营放下炼狱和捷风。选炼狱 E，在落点按住鼠标，虚线表示施放距离，红色代表超距。只有当前步骤有唯一匹配阵营和英雄时才显示该圈。允许放下超距标注以便讲解。
2. 选移动工具，按 Shift 从捷风向外拖动改变朝向，或直接选「朝向」。重叠时优先移动棋子，按 Alt 拖动下层标注。视野默认为 103°，显示距离 35 m 是绘图设置，可在视角设置调整。
3. 设置第一步 2 秒，复制到下一步，再拖动原有棋子。播放会在 2 秒内直线移动并沿最短角度转身。最后一步的时长控制停留时间。拖动时间条暂停预览，点击「编辑本步」返回原始关键帧。支持 0.25–2 倍速、循环、0.25–90 秒单步时长。
4. 导出 JSON 保存朝向、对象标识、技能和各步时长。旧文件没有标识时，按阵营、英雄及同名出现顺序匹配。请复制步骤后移动同一棋子，删除再添加会创建新对象。

## 范围与限制

- 内置地图以 1440 × 1440 绘图单位为基准。每米对应原图宽度 × 地图坐标倍率 × 100。按米标注的圆形通过拖动移动落点，矩形由拖动方向确定，铁臂 E 按距离在有效区间内伸缩。尺寸来自下表，包含条目中的近似值。迷核 X 从起点向拖动方向展开 60° 扇形，内置地图固定半径 40 m。旧版迷核 X 的两端点决定扇形朝向。自定义底图按拖动长度示意半径。
- 视野在地图原始坐标内以 81 条射线检测底图透明区及烟雾圆。底图是二维雷达图，无法精确判断门、箱子、高低差、穿墙或特殊地形。烟内视野按完全遮挡近似。自定义地图没有墙体数据。
- 每个技能从放置步骤开始计时。17 项有时长的效果在连续复制时累计时间，到期隐藏。编辑态保留标注。没有设定时长的技能按步骤显示，删除或不再复制后消失。没有计算投射飞行、启动前摇、持续伤害、寻路和碰撞。技能覆盖图不裁切墙体，侦测半径为上限。
- 数据核对日期为 2026-12-28。横向视角参考 [103° 说明](https://www.esportstales.com/valorant/how-to-increase-fps-video-settings)。圆形列为作用半径，条形列为长 × 宽。空白项未建模。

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
