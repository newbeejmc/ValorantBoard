# ValorantBoard · 离线战术板 0.5

从 GitHub 获取源码后，在项目目录使用 Node.js 20+ 执行 `node setup.cjs`。首次执行从下方三个固定版本的公开仓库获取 43 张 PNG，校验 SHA-256 后构建本地文件。已备齐图片时完全离线。若下载中断可重新执行，已有图片校验不一致时会停止。仓库不附带第三方图片和生成包。

双击 **ValorantBoard.html** 即可使用，也可单独复制此文件。浏览器从文件内读取底图、英雄头像、点位和技能。开发入口 index.html 依赖同目录下的脚本和样式。两个入口可能使用不同的本机存储，迁移前先导出 JSON。

## 编辑器快捷操作

- 左上角地图名是下拉菜单。确认切换将结束播放，清空全部步骤、自定义底图和撤销历史，保留已保存的手册和讲解册。切换攻防视角不清空。
- 用「移动」点击对象，白色虚线环表示选中。按 Delete 或点击「删除」，Esc 取消选择，Ctrl + Z 撤销。按 Alt 拖动可优先选择棋子下方的标注。
- 「测距」从起点拖到终点，显示水平直线距离，单位为米，保留一位小数。读数不考虑地形高度和绕路。
- 「视角与图标」可调整英雄图标。默认直径从画布宽度的 5.83% 调至 3.33%，滑块同时改变头像、朝向箭头和命中范围。这是显示比例，不代表角色碰撞体。
- 「安包区」高亮底图的金色区域。「安包」工具自动显示该图层，在有效区域点击放置爆能器，每步最多一个。判定依据是 PNG 的颜色轮廓，无法识别上下层、临时障碍和具体版本的判定边界。
- 「经济阶段屏障」显示红色进攻线、绿色防守线，仅用于推演参考，不阻止移动。9 张图使用 [ValoReview 社区测量数据](https://github.com/dhinakar-v/ValoReview/blob/main/docs/map-barriers.md)，源工重镇、幽邃地窟、森寒冬港参考[社区通道数据](https://github.com/7ilxs/valorant/blob/main/src/game/buyBarriers.ts)，晶蚀之地按底图通道估算。均非官方碰撞数据。
- 自定义底图无校准数据，测距、安包区和屏障仅在内置地图可用。切回内置底图可恢复相应图层。

## 操作

1. 选择地图或随机选图，设置攻防视角。13 张底图共 300 条点位记录，可以显示包点和出生点、显示全部或关闭。部分地点保留英文。自动旋转让进攻出生点朝下，防守视角再转 180°。旧版存档仍按原始底图坐标读取。
2. 搜索中文名或英文名，按定位、地图上、偏爱筛选。右键收藏。拖拽头像上图，或点击头像再点击地图。侧栏切换攻防颜色，移动工具点击已有棋子可切换技能面板。
3. 选择英雄后，点击左侧技能或按 C、Q、E、X。30 位英雄各有四个主动技能。内置图上 45 项圆形与 6 项定向技能按地图比例绘制，详见[技能和推演说明](TACTICS.md)。未校准技能可按示意标注。
4. 滚轮缩放、中键平移、点击缩放百分比复位。支持画笔、路线、文字和橡皮。Ctrl + Z / Y 撤销和重做。自定义底图关闭内置点位，可恢复内置图并复核位置。
5. 每套最多 10 步，复制到下一步可独立编辑，按 Shift 拖动调整方向。配置步骤秒数，播放时棋子自动过渡，空步骤跳过。讲解册保存单个局面，打开后用左右键翻页。
6. 战术手册保存在当前浏览器，容量有限。清理数据或移动 HTML 后可能无法访问，请导出 JSON 备份。首页可导入本版文件，技能标注需要新版读取。PNG 保存当前完整画面。自定义底图会包含在 JSON 内。

## 测试与构建

- Node.js 24 下运行 `node build.cjs`，从 assets 生成 art.js 并内联到单页。构建会核对素材数量、外部链接和脚本语法。
- `node test.cjs` 使用模拟 DOM 和 Canvas，检查资源路径、攻防投影、120 项技能放置及读档、非法存档、步骤隔离、预览调度和点击命中。测试期间禁用网络。
- Windows PowerShell 运行 `.\bench.ps1` 测量 GDI+ 图片解码和离屏合成。浏览器右上角的「性能测试」另用 Canvas 比较全量绘制和缓存合成，两个场景各采样 5 秒。保持页面可见，结果显示帧率、帧间隔 P95 和 JS 提交耗时 P95，测试不写入战术。
- 详见 [测试记录](PERFORMANCE.md)。

## 数据与素材

- [战术板交互参考](https://www.bilibili.com/toy/udongboard) · [英雄名单](https://playvalorant.com/en-us/agents/) · [中文键位与名称](https://valoranthub.icu/agents/)（13.11 数据快照）。
- [Valorant-API](https://valorant-api.com/) 地图点位数据来自 [ValHeatMap 数据快照](https://github.com/roshanarunk/ValHeatMap/blob/main/backend/app/data/maps.json)，按原图投影至 1440 坐标系。点位译名及技能几何模板为本项目整理。
- 底图取自 [C9 地图目录](https://github.com/ParthParikh-240906/C9/tree/main/frontend/assets/maps)，英雄头像来自 [valorant-aim-analyzer](https://github.com/Eduschm/valorant-aim-analyzer/tree/main/frontend/public/assets/agents) 和 [vct-formline](https://github.com/kien-ngtt196/vct-formline/tree/main/vct_images/agents)。
- 本项目为非官方工具。VALORANT 与相关素材归各自权利人所有。离线图片和内嵌它们的文件仅在本地准备，公开分发前请核对素材使用条件。
