# Sky Force Reloaded 关卡拆解

**[主线 Boss 拆解](https://justin-sky.github.io/SkyForce-Analysis/Boss/)　·　[主线 15 关研究](https://justin-sky.github.io/SkyForce-Analysis/Campaign/)　·　[打开交互网页](https://justin-sky.github.io/SkyForce-Analysis/)　·　[全关对照](https://justin-sky.github.io/SkyForce-Analysis/?overview=1)　·　[下载 22 关汇总 CSV](https://justin-sky.github.io/SkyForce-Analysis/stage-summary.csv)**

收录本次 PC 工程中启用的 22 个可玩场景，含序章、主线第 1–15 关、锦标赛 T1–T5 和圣诞锦标赛 T99。合计 772 组启用编队、3,663 个编队单位。每张循环地图只统计一套配置。

先看[第 10 关的双列车](https://justin-sky.github.io/SkyForce-Analysis/?stage=10&wave=16&t=98)，再切到[第 13 关的方阵](https://justin-sky.github.io/SkyForce-Analysis/?stage=13&wave=33&t=98)。同样是第 98 秒，前者要从车载炮与地面炮之间选目标，后者要在 49 枚飞碟中找出两个击毁后反击的位置。

## 主线 Boss 拆解

[打开逐阶段演示](https://justin-sky.github.io/SkyForce-Analysis/Boss/) · [阅读全部分析](Boss/findings.md) · [比较难度曲线](https://justin-sky.github.io/SkyForce-Analysis/Boss/#curve) · [试排环弹](https://justin-sky.github.io/SkyForce-Analysis/Boss/#lab) · [下载策划试排表](Boss/design-sheet.csv)

15 关中有 10 场关底战、46 次途中小首领遭遇，另列 9 架带 Boss 组件的 LUK 直冲机。按 31 种配置划为 87 个查看片段。第 04、05、07、12、15 关没有独立关底战。

- [第 04 关两架激光机](https://justin-sky.github.io/SkyForce-Analysis/Boss/?stage=4&wave=37&view=route&others=1&t=7.5#studio)可按开卷时间叠看入场路线。选择局部运动片段可分开看位移和换位。
- [第 08 关左右发动机](https://justin-sky.github.io/SkyForce-Analysis/Boss/?stage=8&wave=42&phase=2#studio)每轮同为 14 向，换边后从 3 轮变 7 轮。[第 11 关心脏](https://justin-sky.github.io/SkyForce-Analysis/Boss/?stage=11&wave=23&phase=3&hp=49#studio)可拖动血量，检查增援如何叠加。
- [第 13 关三引擎](https://justin-sky.github.io/SkyForce-Analysis/Boss/?stage=13&wave=82&phase=5&t=1.56#studio)可拖过 1.6 秒分裂点，改变瞄准位置。[第 14 关锯臂](https://justin-sky.github.io/SkyForce-Analysis/Boss/?stage=14&wave=52&phase=1#studio)可观察旋转与关节摆动。[第 15 关 X 翼](https://justin-sky.github.io/SkyForce-Analysis/Boss/?stage=15&wave=30&phase=3#studio)可单看击毁反击。

[关卡对照](Boss/campaign.csv) · [全部遭遇](Boss/encounters.csv) · [阶段条件](Boss/phases.csv) · [武器槽参数](Boss/weapons.csv)。普通档耐久按需要击毁的不重复部件计算。路线和弹幕来自静态配置，示意图采用简化位置和时间样本。设计意图为分析推断，未测量真实通关率。可离线打开 `Boss/index.html`。

## 主线 15 关怎样逐步加压

[打开交互研究页](https://justin-sky.github.io/SkyForce-Analysis/Campaign/)　·　[阅读版](Campaign/campaign-notes.md)　·　[15 关汇总 CSV](https://justin-sky.github.io/SkyForce-Analysis/Campaign/campaign-15.csv)　·　[47 个片段 CSV](https://justin-sky.github.io/SkyForce-Analysis/Campaign/moments.csv)　·　[策划试排模板](https://justin-sky.github.io/SkyForce-Analysis/Campaign/design-sheet.csv)

- [比较第 07、08 关](https://justin-sky.github.io/SkyForce-Analysis/Campaign/?a=7&b=8#compare)。两关各有 42 组、178 个编队单位，10 秒生成峰值从 32 降到 21，扣除主首领后的计数目标标称耐久却从 2,475.5 点升到 5,109 点。
- [定位第 12 关的玻璃支援](https://justin-sky.github.io/SkyForce-Analysis/Campaign/?stage=12&t=132.7&track=x#pace)。同一张图可按进度或开卷秒数对齐各关，并切换生成、同屏、场景炮位、救援与特殊事件。点击片段可直接回看逐波路线。
- [核对解锁门槛](https://justin-sky.github.io/SkyForce-Analysis/Campaign/#gates)，再[试排第 06 关的三列交会](https://justin-sky.github.io/SkyForce-Analysis/Campaign/#lab)。勋章门槛按未启用自由选关的原始主线规则计算。试排只平移原有可见时段，未重算碰撞、伤害或滚屏投影。
- 主线研究单独统计 01–15，含 586 组、2,646 个编队单位。关卡阶段划分和设计动机为配置解读，非实测通关率。研究页数据内嵌，可离线打开 `Campaign/index.html`。

## 怎样读图

- 顶栏切换地图。“全关对照”可筛选模式、切换统计指标并排序。点表中秒数可跳到该关的关键片段。
- 在主图选择编队、炮位或场景目标，拖时间轴看同屏关系。点逐波表里的路线缩略图可以回看对应编队。生成与入画是两个时刻，慢目标可能先触发、后露头。
- 22 关顶部统一提供 16∶9 动态回放、压力与热力图、地面单位出场图和心流曲线。拖动曲线或点击峰值按钮，同步查看路线与弹道。可按整关、本波、当前阶段统计和循环播放。第 5 关按炮位入镜到离场划分本波，其他关卡按编队生成到离场划分。
- 每 80 毫秒根据同屏单位、火力覆盖和避让空间估算一次压力。30–70 为适压，红点标记高压峰，热图白线为玩家航迹。自动走位会对准前方目标并预判来弹，第 5 关沿选定航线移动。拖动飞机固定位置，点击“恢复自动”重新计算。隐藏图层不改变评分。曲线用于比较关卡节奏，未采集玩家受击、击杀或心理状态数据。
- 序章、第 10–15 关和锦标赛支持选队内单位、同步比较两条路线、筛选同轨迹编队。用“此刻链接”保留当前选择与时间。带随机巡航的目标可切换示例分支。对照图还可以选择其他关卡挂接同名轨迹的编队，观察朝向和投放间隔的变化。
- 切换 2、5、10、30 秒窗口，可看峰值区间内每一组的生成刻度和可见时段。对照新进场目标和上一波留下的目标，就能看出前一波给后一波留了多少空档。
- 每关下方有节奏分段、机制分析和数据口径。新增 13 页各提供逐波、逐单位、场景目标三张 UTF-8 BOM 表。第 1–9 关保留各自已有的明细表。
- 离线查看可[下载整个项目](https://github.com/Justin-sky/SkyForce-Analysis/archive/refs/heads/main.zip)，解压后用浏览器打开 `index.html`。也可以直接打开相应目录里的 HTML。GitHub 文件页显示源码，交互查看请使用上面的网页链接。

## 序章与主线

| 关卡 | 编队 | 单位 | 10 秒峰值 | 观察重点 | 关键片段 |
| :-- | --: | --: | --: | :-- | --: |
| [序章](https://justin-sky.github.io/SkyForce-Analysis/?stage=00) | 17 | 117 | 53 | 镜头交给玩家后，三条折返线怎样在同一屏交会？ | [8.31 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=00&wave=2&t=8.31) |
| [第 01 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=01) | 32 | 115 | 16 | 上下包夹的两队几乎同时出发，哪一队先入画？ | [124.2 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=01&wave=26&t=124.2) |
| [第 02 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=02) | 47 | 159 | 24 | 追击、躲弹和救援如何穿插？ | [25.5 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=02&wave=6&t=25.5) |
| [第 03 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=03) | 64 | 256 | 27 | 坦克和固定炮同时出现时，先追机还是先拆炮？ | [220 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=03&wave=60&t=220) |
| [第 04 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=04) | 38 | 123 | 27 | 追击横移的蜘蛛车，还是拦下 47 架橙机？ | [124.5 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=04&wave=27&t=124.5) |
| [第 05 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=05) | 0 | 0 | 0 | 失去武器后，如何穿过炮阵、救人和收星？ | [108 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=05&id=T22&t=108) |
| [第 06 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=06) | 44 | 174 | 30 | 从三列交叉到双向列车，什么时候换边？ | [205 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=06&id=T2-06&t=205) |
| [第 07 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=07) | 42 | 178 | 32 | 九架直升机压阵后，为什么最后四列容易漏掉？ | [203.76 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=07&wave=40&t=203.76) |
| [第 08 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=08) | 42 | 178 | 21 | 三过中线的机群如何与地面火力交错？ | [185.5 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=08&wave=32&t=185.5) |
| [第 09 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=09) | 33 | 156 | 23 | 三列迎击与海上交火，敌机最多时火力也最强吗？ | [157.22 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=09&wave=30&t=157.22) |
| [第 10 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=10) | 27 | 117 | 23 | 空中留白时，两列车上的炮位怎样接管压力？ | [98 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=10&wave=16&t=98) |
| [第 11 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=11) | 23 | 98 | 24 | 六车接力之后，巨型履带车怎样从背景驶入战场？ | [73.5 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=11&wave=12&t=73.5) |
| [第 12 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=12) | 28 | 138 | 26 | 约 79.55 秒没有新编队，为什么还要抢时间打碎玻璃？ | [132.7 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=12&id=V09&t=132.7) |
| [第 13 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=13) | 82 | 247 | 55 | 49 个独立编队怎样拼成 7×7 方阵，哪些目标会在击毁时反击？ | [98 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=13&wave=33&t=98) |
| [第 14 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=14) | 52 | 514 | 104 | 同屏 63 个编队单位，为什么只有 15 个计入击毁？ | [132.18 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=14&wave=16&t=132.18) |
| [第 15 关](https://justin-sky.github.io/SkyForce-Analysis/?stage=15) | 32 | 193 | 57 | 火箭起飞前后，追无人机和抢打火箭的时机怎样冲突？ | [118.24 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=15&id=R04&t=118.24) |

## 循环锦标赛

页面中的循环计算器可以改变累计加难次数，比较耐久、敌弹系数、滚屏速度和射速插值。主图保留模板的第一次经过。首次加难、末队生成、下一轮首组触发可能相互交错。

| 关卡 | 编队 | 单位 | 10 秒峰值 | 观察重点 | 关键片段 |
| :-- | --: | --: | --: | :-- | --: |
| [T1](https://justin-sky.github.io/SkyForce-Analysis/?stage=T1) | 36 | 128 | 27 | 炮阵如何接替车队，下一轮为何会提前开始？ | [60.05 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=T1&id=G08&t=60.05) |
| [T2](https://justin-sky.github.io/SkyForce-Analysis/?stage=T2) | 37 | 228 | 58 | 十架一列减到五架，补位速度为何反而变成四倍？ | [32.2 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=T2&wave=8&t=32.2) |
| [T3](https://justin-sky.github.io/SkyForce-Analysis/?stage=T3) | 6 | 36 | 36 | 第一架蓝机出现前，炮阵怎样独立支撑近 80 秒？ | [66.59 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=T3&id=G50&t=66.59) |
| [T4](https://justin-sky.github.io/SkyForce-Analysis/?stage=T4) | 28 | 265 | 85 | 两份轨迹如何变出摆动、四列交叉和下沿突入？ | [61.07 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=T4&wave=21&t=61.07) |
| [T5](https://justin-sky.github.io/SkyForce-Analysis/?stage=T5) | 27 | 90 | 20 | 滚屏慢了，为什么会有十二架导弹机和两辆坦克同时在场？ | [108.6 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=T5&wave=23&t=108.6) |
| [T99 圣诞](https://justin-sky.github.io/SkyForce-Analysis/?stage=T99) | 35 | 153 | 29 | 专机没有僚机时，如何安排换圈后集中的五次救援？ | [99.3 秒 ↗](https://justin-sky.github.io/SkyForce-Analysis/?stage=T99&wave=29&t=99.3) |

## 统计口径和局限

- 编队按启用的 Wave 对象计数，包括由编队生成的车辆、小头目与首领。共用生成时刻的各组分别计数。场景预放的炮位、救援点、补给和机关另列。第五关没有常规编队，比例任务为收星。
- 时间窗峰值按单个单位的生成时刻滚动统计，含起点、不含终点，排除关底首领。第 14 关包含 122 个不计入击毁的高速单位。生成总数、同屏峰值、实际火力和勋章分母各有不同用途。
- 时间与几何路线由本地场景配置、相机、运动轨迹和事件脚本静态推算。按普通配置、PC 横屏、未提前击毁估算。图中以中心投影判断可见，弹幕按挂载配置和时序估计，不计算碰撞、实际玩家操作和完整首领战。序章以镜头交接为零点。解读中的设计意图属于分析推断。
- 收录范围依据 `ProjectSettings/EditorBuildSettings.asset` 中启用的战役和锦标赛场景。参数表虽有 `Stage_16` 条目，当前工程没有对应的可玩场景，因此没有推测第 16 关的敌人或路线。
- 路线数据内嵌在各关 HTML。播放需要保留上级目录的共享 JS 和 CSS 文件，武器参数由各关的 `stage-XX-weapons.csv` 提供复核。仓库仅包含研究页面和统计表，不包含游戏程序、美术资源或 Unity 工程。


## 统一播放器

序章、主线 15 关和 6 张锦标赛地图共用 `stage-player.js` 与 `stage-player.css`。全关重播从零点开始，重播本组使用当前片段的时间范围。拖动时间条可暂停并回看，倍速范围为 0.25× 至 8×。点击火力模拟下的按钮定位到武器示例。

- [第 7 关定向导弹池](https://justin-sky.github.io/SkyForce-Analysis/?stage=07&t=143.25)和[第 2 关首领双束](https://justin-sky.github.io/SkyForce-Analysis/?stage=02&wave=47&t=232.7)适合对照固定方向与追瞄火力。
- 拖动准星改变假定站位，已经发出的弹也会按新站位重新计算。第 5 关默认使用原有参考路线，EMP 保留专用轨迹。击毁示例按可见窗口中点估算，不自动移除敌人。
- `fire-profiles.js` 保存 Unity 武器、弹体和挂载参数，`fire-sim.js` 按发射时间计算弹幕。各页的“武器参数与模拟范围”可下载对应 CSV。入镜、炮口位置、角度、首发时刻、动画前导与后续运动均有近似。锦标赛取首圈。首领展示初期武器，拆件与后续阶段另见 Boss 拆解。

如果本地保留了相邻的 `SkyForceUnityProject/Assets/_Game`，运行 `python tools/build_weapon_profiles.py` 可按当前页面的编队与场景点位顺序重新生成武器参数和 CSV。
