# ValorantBoard · 离线战术板与跨端局域网协作

从 GitHub 获取源码后，在项目目录使用 Node.js 24+ 执行 `node setup.cjs`。首次执行从下方三个固定版本的公开仓库获取 43 张 PNG，校验 SHA-256 后构建本地文件。已备齐图片时完全离线。若下载中断可重新执行，已有图片校验不一致时会停止。仓库不附带第三方图片和生成包。

双击 **web/ValorantBoard.html** 即可使用，也可单独复制此文件。浏览器从文件内读取底图、英雄头像、点位和技能。开发入口 web/index.html 依赖本地脚本、样式和共享模块。两个入口可能使用不同的本机存储，迁移前先导出 JSON。

## 项目目录

- `web/` 包含网页编辑器、多人服务、离线构建、测试和本地素材。单文件入口为 `web/ValorantBoard.html`。
- `miniprogram/` 是微信小程序源码。跨端共用的数据与纯函数放在 `miniprogram/shared/core.js`，供两端直接加载。微信打包时无需访问源码目录外的模块。
- 根目录保留 npm 命令、启动脚本与本地配置。个人微信配置和 SQLite 数据不提交。

## 微信开发者工具

1. 首次克隆后执行 `npm ci` 和 `npm run setup`。准备脚本会保留已有 AppID，将本机 `project.config.json` 的 `miniprogramRoot` 指向 `miniprogram/`。没有个人配置时生成游客配置，正式预览请使用自己的 AppID。
2. 在微信开发者工具中导入**仓库根目录**，项目类型选择小程序。已导入时重新打开项目，选择普通编译，首页为 `pages/board/index`。无需启动网页服务器或构建小程序 npm。
3. 通过地图名称切图。横滑英雄列表，点按地图放置，拖动调整。技能栏使用 C/Q/E/X，反弹技能可点按切换次数。切换地图或退出页面后，本次小程序编辑不会保留。
4. 小程序支持单人和局域网房间。共享英雄、技能参数、地图坐标、落点吸附和反弹算法。部分技能只标示路径或落点。支持时间轴播放、成员管理和邀请。

## 局域网联调（电脑网页 + 微信小程序）

1. 电脑双击 `start-lan.cmd` 或准备好资源后运行 `npm run start:lan`，保持窗口打开。看到 READY 后，电脑访问 http://127.0.0.1:4174/ 创建房间，建议设临时密码。网页房间顶部显示手机要填的地址。4173 仍是独立的纯本机服务。
2. 手机与电脑在同一可信局域网。先用手机浏览器打开控制台 Phone 行的地址，看到 ValorantBoard OK 后，在开发者工具编译并扫码预览，点「局域网协作」，输入电脑地址（如 192.168.1.8:4174）、昵称、房号和密码，点「加入房间」。地址不要带 http:// 或 /health。也可由手机建房。不要将手机端地址填为 127.0.0.1。
3. 验收时，电脑放警告，手机放英雄，双方确认各看见两个对象。手机撤销，确认电脑的警告保留。切换至相同步骤后测试拖动，最后测试观察权限、断网重连与切图。手机按步骤编辑，切换步骤、重连和冲突恢复会重置个人撤销记录。退出房间后返回本次页面保留的单人草稿。
4. 若电脑入口也打不开，先看控制台是否已启动或端口冲突。若只有手机超时，确认热点允许主机与客户端互访、VPN 允许本地网络、Windows 对可信网络允许 Node 的入站连接。可换到同一路由器下测试，避免关闭整套防火墙。手机浏览器能打开但微信失败时，核对微信本地网络权限、地址、版本和开发者工具调试日志。
5. 默认优先选择 WLAN。多网卡时可在 PowerShell 先设置 `$env:BOARD_LAN_IP='192.168.1.8'`（换成本机实际地址）或 `$env:PORT='4180'`，再启动。使用独立的 rooms.sqlite-lan。仅限可信内网，HTTP/WS 明文，勿使用重要密码、转发端口或暴露到公网。Ctrl+C 停止。
6. `npm run test:lan` 需要可用的内网 IPv4 和 Chrome。测试以临时端口和内存数据库验证回环网页与内网小程序 Page 适配器的真实 WebSocket 通信，再验证两个内网页面。手机扫码验收需另外进行。
5. `npm run test:mini` 检查入口和资源，并用 Chrome Canvas 与微信接口适配层测试页面逻辑。若已安装 Windows 微信开发者工具，还会尝试使用本地 WCC 和 WCSC 编译。非默认目录可设置 `WECHAT_WCC_DIR`。这项测试不包含 IDE 模拟器的界面验收。

## 触屏操作与房间推演

- 单指编辑，双指捏合缩放 1 至 5 倍，双指同向移动平移，点百分比复位。旋转手机进入横屏布局。棋子和技能图标联动缩放，范围 40% 至 180%。这些显示设置只影响自己。
- 选择「朝向」后从英雄向外拖动。「视野」显示 103°、35 米的近似视野，按地图遮挡、烟雾与墙体裁剪。测距使用地图比例尺，显示两点直线距离。
- 复制到下一步后移动同一枚棋子，设置步骤秒数，再播放。网页与小程序共用路径规划和时间轴采样。房主可带动其他成员播放，其他人可以自行预览。切图会清空全部步骤。
- 展开房间面板可邀请好友。分享卡片预填地址和房号，收件人仍需填写昵称及密码。局域网邀请需要能访问同一台电脑。房主可变更权限、移出成员、转让或关闭房间。延迟数值是应用层往返时间。
- 更换服务端版本前请先保存重要战术，重新启动服务后在开发者工具重新编译。测试命令为 `npm run test:lan`，包括真实网页和小程序 Page 适配器联调。横屏、双指及微信分享还需真机验收。

## 公网部署与域名

Vercel 版本使用 Blob 保存房间，并通过短轮询同步。它适合小范围测试，受 Blob 并发写入和额度影响，可能返回“房间繁忙”。公网正式联机可改用本仓库自带的单机 Socket.IO 代理服务，房间状态保存在服务器 SQLite 中，网页与实时连接都由同一台 VPS 提供。

### 将 dsgtacticboard.cloud 指向 VPS

1. 在域名 DNS 管理页添加根域 A 记录，主机记录填 `@`，记录值填 `103.236.82.211`。如果要使用 `www`，再添加 CNAME 到 `dsgtacticboard.cloud`。删除会与新记录冲突的旧 A、AAAA 或 CNAME 记录。DNS 生效后，`dsgtacticboard.cloud` 应解析到这台 VPS。
2. 天火云 NAT 转发设置为外部 TCP `27604` 到内部 TCP `443`，NAT 建站将域名 `dsgtacticboard.cloud` 的外部 80 指向内部 80。最终 HTTPS 地址为 `https://dsgtacticboard.cloud:27604/`。服务器防火墙只需允许相应内部入口和现有 SSH 管理端口，不要把 Node 的 4175 端口开放到公网。
3. 在 VPS 安装 Node.js 24+、npm、Nginx 和 Certbot。Ubuntu 20.04 的系统 Node.js 版本可能过旧，可从 npmmirror 的 Node 发行镜像安装 Node 24。创建 `valorantboard` 系统用户，把仓库放在 `/opt/valorantboard`，并确保该用户可读项目文件。安装依赖后启用服务。

```sh
cd /opt/valorantboard
npm ci --registry=https://registry.npmmirror.com
npm run setup
sudo install -d -o valorantboard -g valorantboard /var/lib/valorantboard
sudo install -m 0644 deploy/valorantboard.service /etc/systemd/system/valorantboard.service
sudo install -m 0644 deploy/nginx-valorantboard-http.conf /etc/nginx/sites-available/valorantboard
sudo ln -s /etc/nginx/sites-available/valorantboard /etc/nginx/sites-enabled/valorantboard
sudo nginx -t
sudo systemctl daemon-reload
sudo systemctl enable --now valorantboard nginx
sudo systemctl reload nginx
sudo install -d -m 0755 /var/www/letsencrypt
sudo certbot certonly --webroot -w /var/www/letsencrypt -d dsgtacticboard.cloud --non-interactive --agree-tos --register-unsafely-without-email
sudo install -m 0644 deploy/nginx-valorantboard.conf /etc/nginx/sites-available/valorantboard
sudo nginx -t
sudo systemctl reload nginx
sudo systemctl restart valorantboard
```

`deploy/valorantboard.service` 将 Node 仅绑定到回环地址 4175，并把房间数据库写入 `/var/lib/valorantboard/rooms.sqlite`。需要先确认 HTTP-01 挑战路径可经 NAT 建站到达内部 80，证书签发成功后再安装 TLS 配置。Certbot timer 负责续期。若系统的 Node 可执行文件不在 `/usr/bin/node`，把服务文件里的 `ExecStart` 改成实际路径。确认 `systemctl status valorantboard nginx` 正常后，从外网打开 `https://dsgtacticboard.cloud:27604/`，再用两个浏览器加入同一房间测试编辑和重连。

备案信息若需要显示在网页底部，可在服务文件中增加 `Environment=BOARD_ICP=你的备案号`，只填备案号文字，不包含网址。备案通过不代表 DNS 已生效，也不代替服务器接入商要求的接入备案手续。

### 当前 VPS 部署进度

截至 2026-12-30，应用、Node.js 房间服务和 Nginx 已部署到天火云 VPS。服务器本机的 `/health` 与 Socket.IO 轮询握手已验证通过。域名 DNS 指向 `103.236.82.211`，NAT 规则为 TCP `27604 → 内部 443`，建站规则为域名 HTTP `80 → 内部 80`。应用已配置公网端口 `27604`，以便浏览器来源校验和 CSP 与实际访问地址一致。

公网 HTTPS 尚未验收。Ubuntu 20.04 服务器当前使用官方 APT 源，Certbot 尚未安装。确认 APT 镜像可用并安装 Certbot 后，先使用 HTTP-01 验证签发证书，再切换 Nginx 到 TLS 配置。不要在证书签发成功前切换到引用证书文件的 Nginx 配置。

Ubuntu 20.04 配置阿里云镜像并安装 Certbot 的命令如下。先备份现有源，再刷新索引：

```sh
cp /etc/apt/sources.list "/etc/apt/sources.list.backup.$(date +%Y%m%d%H%M%S)"
sed -i \
  -e 's|http://archive.ubuntu.com/ubuntu|http://mirrors.aliyun.com/ubuntu|g' \
  -e 's|http://security.ubuntu.com/ubuntu|http://mirrors.aliyun.com/ubuntu|g' \
  /etc/apt/sources.list
apt update
apt install -y certbot
```

Windows PowerShell 上传部署包时，按 SSH 提示输入密码，不要把密码写入命令：

```powershell
scp -P 34745 "$env:TEMP\valorantboard-deploy.tar.gz" root@103.236.82.211:/tmp/valorantboard-deploy.tar.gz
```

服务器安装 Certbot 后，在 root SSH 会话执行：

```sh
certbot certonly --webroot -w /var/www/letsencrypt -d dsgtacticboard.cloud
```

签发成功后安装 TLS 配置并重启服务：

```sh
cp /opt/valorantboard/deploy/nginx-valorantboard.conf /etc/nginx/sites-available/valorantboard
nginx -t && systemctl reload nginx
systemctl restart valorantboard
```

最后从外网检查 `https://dsgtacticboard.cloud:27604/`、`https://dsgtacticboard.cloud:27604/health`，并用两个浏览器测试同房间协作与断线重连。若 Certbot 报错，先检查天火云是否把 HTTP-01 挑战路径转发到这台 VPS 的 80 端口，以及域名是否已完成该服务商要求的备案接入。

从 Vercel 切换时，在域名 DNS 管理页把网站记录改为 VPS 地址，并在 Vercel 项目中移除这个自定义域名，避免两个平台争用同一域名。切换不会自动迁移现有 Vercel Blob 房间，提醒房间成员保存战术并重新建房。验证新站正常后，可继续保留 `dsgtacticboard.vercel.app` 作为测试站。

独立服务的容量取决于这台 VPS 的资源，SQLite 数据需纳入服务器备份。

## Vercel 网页测试站

打开 https://dsgtacticboard.vercel.app ，填写昵称和至少 8 位的临时密码创建房间。队友打开邀请链接或输入六位房号，使用相同密码加入。单人模式仍可直接使用。房间与局域网隔离，微信小程序仍使用原有服务。

网页每隔几秒同步已提交的编辑。按对象校验冲突，不同步拖动预览、光标和播放进度。成员列表记录已加入的身份。前台页面会自动续期，连续闲置约两小时后房间到期，过期记录在下次访问时清除。非房主停止同步约半小时后，其他人加入时可回收其名额。临时断网时保留当前页面并重试，等待同步恢复后再刷新。结束测试请由房主点击关闭房间，以立即移除记录。请勿存入敏感信息。

Vercel 项目需关联私有 Blob，服务端使用 BLOB_READ_WRITE_TOKEN。构建脚本只发布 dist/index.html 和 api/room.js。每次云构建通过独立临时房间检查存储并发写入。此版本适用于小范围测试，受存储操作额度限制。

本地测试执行 `node setup.cjs`、`node cloud-build.cjs`、`node cloud-test.mjs`。维护者可运行 `node cloud-test.mjs --live` 测试已上线的 HTTPS 接口，该命令会创建并关闭一个独立测试房间。

## 独立服务器互联网联调准备

默认不启用。需要你控制的服务器与域名，以下示例使用同机反向代理，单实例 Node 服务负责房间状态。

1. 在服务器部署本仓库，执行 `npm ci`。给 Node 服务设置 `BOARD_PUBLIC_HOST`（仅小写域名，不含协议、路径或端口）。
2. 运行 `npm run start:proxy`，仅在回环地址 4175 端口监听，使用独立的 rooms.sqlite-proxy。使用 `deploy/nginx-valorantboard.conf` 配置 Nginx 反向代理，并由 Certbot 管理 TLS 证书。对外仅提供 HTTPS/WSS 入口，配置 DNS、证书、入站限制和限流后再开放给测试成员。
3. 将 miniprogram/shared/remote.js 导出值改成该域名，配置微信小程序的 socket 合法域名，重新编译预览。地址留作预设域名走 WSS，输入局域网 IP 仍可走原来的内网模式。互联网建房密码至少 8 位。
4. `npm run test:proxy` 在本机测试代理后端策略与两端入房，未经过公网、真实 TLS 证书或微信审核。部署时还需从外网验证 /health、WebSocket 升级、扫码进入同一房间和断线恢复。此模式供受控联调，尚未实施公网容量与滥用防护验收。

## 本机多人联调

使用 Node.js 24 和 npm，在项目目录依次运行以下命令。首次安装需要联网。已安装依赖和资源后可直接运行 `npm start`，Windows 也可双击 `start-local.cmd`。

```sh
npm ci
node setup.cjs
npm start
```

1. 打开 [本机战术板](http://127.0.0.1:4173/)，选择地图，输入昵称和可选密码，点击「创建房间」。新房间从空白战术开始。
2. 在同一台电脑的另一个标签页或浏览器打开邀请链接，输入另一个昵称和密码，点击「加入房间」。也可在首页输入六位房间号。最多 10 人。不需要账号。链接只含房间号。
3. 房主在成员列表中设置编辑者、观察者，转让房主或移出成员。只有房主能切图、使用清空按钮和同步全员播放。其他成员可以独立预览。房主切图会清空所有步骤。
4. 英雄、标注、技能轨迹和步骤时长按对象同步。编辑时锁定同一对象，锁每 2 秒续期，超时 5 秒释放。缩放、棋子大小、阵营视角保留在本机。指针与拖动预览只在相同步骤显示。个人撤销遇到被别人修改的对象会跳过。
5. 断线时暂停编辑，浏览器重连后拉取房间状态。若其他成员仍在线，断线身份保留约 30 秒。关闭房间会删除房间记录。全部掉线后，房间最多保留约 1 小时。需要长期保留的战术请另存手册或导出 JSON。重新加入后个人撤销历史重置。
6. 服务器只监听本机回环地址，默认端口 4173。使用 Ctrl+C 停止。房间和临时身份存储在本地 `rooms.sqlite`，已排除在 Git 之外。服务仅用于本机联调，请勿直接暴露到公网。在线模式暂不支持导入自定义底图或载入旧战术。

### 测试

- `npm test` 构建离线包、执行编辑器回归、房间协议和 SQLite 重启恢复测试。
- `npm run test:browser` 使用本机 Chrome 的两个独立上下文验证实际协作。可通过环境变量 BROWSER 选择其他已安装的 Playwright 浏览器通道。
- `npm run test:load` 模拟 10 个客户端并发编辑，测量本机确认耗时和投递数量。测试使用独立端口，不写入日常房间。

## 海神 Q · 狂潮

点击地图起点后松开，移动鼠标引导水墙，再次点击结束。也可按住拖画、松开完成。Esc 或右键取消。水墙可穿过地形，按整条折线累计距离，达到上限后终点停止延伸。可连续放置多道水墙，分别移动、删除或撤销。内置地图上限 60 米，自定义底图为 60 格示意。播放时每条新水墙保留 15 秒，未模拟生成延迟和视野遮挡。参数见 [High Tide](https://wiki.playvalorant.com/en-us/High_Tide)。

## 编辑器快捷操作

- 左上角地图名是下拉菜单。确认切换将结束播放，清空全部步骤、自定义底图和撤销历史，保留已保存的手册和讲解册。切换攻防视角不清空。
- 用「移动」点击对象，白色虚线环表示选中。按 Delete 或点击「删除」，Esc 取消选择，Ctrl + Z 撤销。按 Alt 拖动可优先选择棋子下方的标注。
- 「位移路径与终点」默认开启。复制到下一步后拖动棋子，阵营色虚线和箭头显示移动方向，圆环标记终点。编辑和播放时显示到下一非空步骤的路径，最后一步保留上一段路径。单步拖动仅在拖动期间预览，关闭开关可隐藏标记。
- 拖动英雄时可穿过墙体及空白区。松手、点击放置或从英雄栏拖入时，如果按默认 50% 棋子大小计算的固定站位空间不足，会按直线距离吸附到最近可放置的位置。推演沿可用区域绕行，不连通时在下一步切换位置。旧站位越界时会尝试移至附近有效位置，请复核。自定义图只识别图片边界和透明区，无法判断不透明背景中的墙体。
- 「测距」从起点拖到终点，显示水平直线距离，单位为米，保留一位小数。读数不考虑地形高度和绕路。
- 「棋子与技能图标」默认 50%（直径 24 个画布单位），范围 40%–180%，每档 10%。同步调整头像、朝向箭头、技能徽标及点击范围，技能作用距离不变。尺寸仅影响显示和点击范围，不改变棋子坐标、保存状态或推演路径；拖放时始终使用默认 50% 的固定站位判定，放大显示可能覆盖墙体边缘。
- 工具栏的「爆能器」和「警告」可点击或拖动到任意位置，支持移动、删除和撤销。需要检查安包区域时请使用「安包」。
- 「安包区」高亮底图的金色区域。「安包」工具自动显示该图层，在有效区域点击放置爆能器，每步最多一个。判定依据是 PNG 的颜色轮廓，无法识别上下层、临时障碍和具体版本的判定边界。
- 「经济阶段屏障」显示红色进攻线、绿色防守线，仅用于推演参考，不阻止移动。9 张图使用 [ValoReview 社区测量数据](https://github.com/dhinakar-v/ValoReview/blob/main/docs/map-barriers.md)，源工重镇、幽邃地窟、森寒冬港参考[社区通道数据](https://github.com/7ilxs/valorant/blob/main/src/game/buyBarriers.ts)，晶蚀之地按底图通道估算。均非官方碰撞数据。
- 自定义底图无校准数据，测距、安包区和屏障仅在内置地图可用。切回内置底图可恢复相应图层。

## 操作

1. 选择地图或随机选图，设置攻防视角。13 张底图共 300 条点位记录，可以显示包点和出生点、显示全部或关闭。部分地点保留英文。自动旋转让进攻出生点朝下，防守视角再转 180°。旧版存档仍按原始底图坐标读取。
2. 搜索中文名或英文名，按定位、地图上、偏爱筛选。右键收藏。拖拽头像上图，或点击头像再点击地图。侧栏切换攻防颜色，移动工具点击已有棋子可切换技能面板。
3. 选择英雄后，点击左侧技能或按 C、Q、E、X。30 位英雄各有四个主动技能。技能按英雄配色。霓虹 C 拖出双墙，星礈 X 点击两点生成星墙，不死鸟 C 跟随鼠标转弯。内置图支持 52 项圆形、14 项条形、2 项扇形，以及独立墙体和路径工具，详见[技能和推演说明](web/TACTICS.md)。未校准技能可按示意标注。
4. 滚轮缩放、中键平移、点击缩放百分比复位。支持画笔、路线、文字和橡皮。Ctrl + Z / Y 撤销和重做。自定义底图关闭内置点位，可恢复内置图并复核位置。
5. 每套最多 10 步，复制到下一步可独立编辑，按 Shift 拖动调整方向。配置步骤秒数，播放时棋子自动过渡，空步骤跳过。讲解册保存单个局面，打开后用左右键翻页。
6. 战术手册保存在当前浏览器，容量有限。清理数据或移动 HTML 后可能无法访问，请导出 JSON 备份。首页可导入本版文件，技能标注需要新版读取。PNG 保存当前完整画面。自定义底图会包含在 JSON 内。

## 测试与构建

- 在 `web/` 下执行 `node build.cjs`，从 assets 生成 art.js 并内联到单页。构建会核对素材数量、外部链接和脚本语法。
- 在 `web/` 下执行 `node test.cjs`，使用模拟 DOM 和 Canvas，检查资源路径、攻防投影、120 项技能放置及读档、非法存档、步骤隔离、预览调度和点击命中，并回归验证全部 15 档缩放下站位、存档、撤销历史、推演路径不变以及固定落点吸附。测试期间禁用网络。
- Windows PowerShell 运行 `.\bench.ps1` 测量 GDI+ 图片解码和离屏合成。浏览器右上角的「性能测试」另用 Canvas 比较全量绘制和缓存合成，两个场景各采样 5 秒。保持页面可见，结果显示帧率、帧间隔 P95 和 JS 提交耗时 P95，测试不写入战术。
- 详见 [测试记录](web/PERFORMANCE.md)。

## 数据与素材

- [战术板交互参考](https://www.bilibili.com/toy/udongboard) · [英雄名单](https://playvalorant.com/en-us/agents/) · [中文键位与名称](https://valoranthub.icu/agents/)（13.11 数据快照）。
- [Valorant-API](https://valorant-api.com/) 地图点位数据来自 [ValHeatMap 数据快照](https://github.com/roshanarunk/ValHeatMap/blob/main/backend/app/data/maps.json)，按原图投影至 1440 坐标系。点位译名及技能几何模板为本项目整理。
- 底图取自 [C9 地图目录](https://github.com/ParthParikh-240906/C9/tree/main/frontend/assets/maps)，英雄头像来自 [valorant-aim-analyzer](https://github.com/Eduschm/valorant-aim-analyzer/tree/main/frontend/public/assets/agents) 和 [vct-formline](https://github.com/kien-ngtt196/vct-formline/tree/main/vct_images/agents)。
- 本项目为非官方工具。VALORANT 与相关素材归各自权利人所有。离线图片和内嵌它们的文件仅在本地准备，公开分发前请核对素材使用条件。
