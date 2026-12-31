# C2 渲染基线 · G0 冻结版

2026-12-31 · 以下数据来自改造前工作区，保留原报告的测量精度、证据路径与当时的限制。各节中的“本轮”指对应历史测量轮次。G0 建档通过，四张图均未达到 ACC-01。仅熔岩通过 ACC-02。

| Act / 帧 | D45 | P50 | D5 | 超亮 | 影调 / 剪影 / 湿面或热光 / 特效 / HUD | 总分 |
|---|---:|---:|---:|---:|---|---:|
|1-1A F1102|21.84%|60.26|0%|1.14%|3 / 4 / 3 / 4 / 3|17|
|1-2 F5068|5.64%|88.61|0%|2.88%|2 / 4 / 2 / 4 / 3|15|
|2-2C F10300|50.75%|44.46|0%|1.07%|5 / 4 / 2 / 4 / 3|18|
|2-3 F11592|11.68%|86.86|0%|0.34%|2 / 3 / 2 / 3 / 3|13|

RTX 5060，768×720，DPR 1。两窗均为 60 fps，脚本均值分别为 1-2 的 3.99 ms 和 2-2C 的 3.64 ms，geo=748，tex=424。51 GLB raw 15.30 MB，boss_mantis 与 ryu 超过 1 MiB。单章便携增量 >5 MiB、单 GLB >1 MiB 或冷启及切关耗时恶化 >20% 触发专项复审。

## G1 实测参数签收区 · G1-C R2 已冻结

仅限 Act 1-2。main 4bb77a66b73362e869d12c66fd3719031a305bff 加 G0/G1 工作区，源码清单 s9#4:40，参数 s9#4:25，独立 focused 报告 s11#2:16，8/8 PASS。后续 G2 调参须另行实拍。SHA-256 如下。

| 对象 | SHA-256 |
| --- | --- |
| manifest，51 GLB | 9530ef406519432c0cea0a4acb35ad2219a6c64ff178d6ef6f25526a90b186bb |
| dist 按路径排序的 inventory，167 文件，16,122,004 B | a89f37570d673e2d18c73079ac313057d0b941365947abccfbce3cb68ace3f02 |
| portable 单入口，9,943,332 B | 794cb4424e47d1f2ad773959459327b273ebef4c8b372dde21c6f127dc962845 |
| replays/ng3-act1-boss.json，V1 F5040，510 帧，断点 4/4 | 15f746a8bf52c22a4bc56e2a0e712de84c315e05537bf37b856a46b34a46e7a9 |

### 已签收渲染值

| 分项 | 参数（RGB 三元组为线性值，十六进制为 sRGB） |
| --- | --- |
| three 0.180.0 | 768×720 HalfFloat、MSAA 0，RenderPass → 384×360 UnrealBloomPass（阈值 0.90、强度 0.235、半径 0.14）→ OutputPass（ACESFilmic 曝光 0.87）→ FXAA |
| 照明 | 环境 0.21，半球 #3a5d8a / #2a1a18 ×0.24，主光 #b3d6ec ×1.34 相对焦点 (−90,170,160)，轮廓 #69e7ff ×2.75 位置 (95,90,−80)。警灯 #ff183b 半径 94 强度 380+105sin(0.09f)，培养舱 #44ffef 半径 75 强度 245+36cos(0.05f) |
| 空间 | 天顶 #040915 至地平 #102735，雨 #52778b 速 3.4 长 3.8。雾面中心 (128,0,−9)，斜率 0.42，光束/低雾/背光系数 0.115/0.031/0.046，警灯 x=43/216 |
| Noir-Fresnel | 视空间扰动法线和视线，点积限至 [0,1]，指数 3.6，侧面抑制 smoothstep(0.005,0.12)，主光遮罩 smoothstep(0.03,0.68)。线性增益/封顶为角色 2.3/0.49、环境 0.25/0.09。主角 (0.31,0.82,1)，螳螂 (1,0.095,0.065)，环境 (0.36,0.63,0.76) |
| 材质 | 角色/地面/环境底色倍率 1.03/0.22/0.14，角色环境 3.1，粗糙度 max(0.28,原值×0.79)，地面粗糙/金属 0.87/0.23。甲面 (0.014,0.023,0.036)，围巾边/身 0.38/0.27，眼缝与强化刃 6、普通刃 1.35。炉心/复眼/热刃 (1,0.008,0.016) ×10/7/6.6。舱液 0.34、端盖 (0.17,0.81,0.99) ×2.3，场馆红灯 5、天窗 0.64 |
| wetDeck | 仅 primary_floor 的 [x0,x1+1)，镜面 y=120−floor.y+0.1596834，覆层再加 0.012，z=−11.5 至 128。Layer 6 白名单，384×360 HalfFloat、MSAA 0、镜像关阴影，每帧 0 或 1 次。投影偏移 1.38，纵向压缩采样 3.75，湿度 smoothstep(0.19,0.72)，扰动 0.022/0.052，Fresnel 指数 5，反射权重 0.51+0.69F，边光 0.52，光斑 x=104、宽 19、强度 15.5 |
| 动作 | NES 屏幕轴 (x,120−y)，螳螂缩放 0.94，纵向补偿 38.066914×0.94−18。刀弧 (2.45,3.6,4.4)，LV1/LV2 比 1/1.4263，角度 facing×(3−slashFrame)×0.19，刀光点灯 720。围巾 1/2 帧，火花池 36 枚三层 5/7/9 帧，前三帧局部灯 540/(1+age)、横震 +1/−2/+1 px、纵震 +1/−1/−1 px。弹面 14×8，半径 2.8–3.15，环心半径 2.55，热色 (5.8,0.12,0.035)，顺序 100 |
| HUD | 顶部 42/240 对应 126/720，独立 1280×210 透明画布，斜切 ±0.78，16 格，青 #98faff、红 #ff514c，矢量图标。未知隐藏 Boss 条，真实零值保留空框 |

### 独立取证结果

按目标帧前 10 帧 seek 后逐帧推进。s11#2:8–12 五板记录 ACC-01 影调/剪影/反射/打击/HUD **9/8/8/8/9，42/50**。剔除顶部 126px，F5068 D45 72.86%、P50 27.07、D5 12.23%、Y′>220 占 0.651%。F5110、F5200、F5280、F5488、远左斩超亮分别为 0.739%、0.668%、0.644%、0.899%、0.673%。320px、关 Bloom/关轮廓/合成通过。镜像开关 1/0，去静态双差 >6 共 37,400–41,469 px。HUD 透明 71.96%，切换后 3D 差异 0 px，F5488 跳变与干净重绘差 2 px。四计数器全零，缺 ryu 的 404 注入触发失败。

Windows 10.0.26200 x64，独立无头 Chrome 159.0.8154.113，RTX 5060 ANGLE D3D11，DPR 1。s11#2:3–4 每轮预热 125、采样 260 帧，F5165–5425。dist 两轮和 file:// 两轮均为 59.998–59.999 fps，脚本 mean 3.897–4.016、P95 4.4–4.5、P99 4.5–4.7、max 4.6–7.5 ms，over12ms=0，最大间隔 16.9 ms，>25 ms 为零。镜像 1 次，487.2 calls、393,984 triangles，几何/纹理 700/407 稳定。便携 F5068 对照及恢复 diffGt6=0。范围仅为 G1 快速回归，ACC-16 四场景长测另验。

## 数据来源

按 s6#1:1、s1#1:1、s2#2:3、s3#2:1 顺序归档。s6#1:1 与本地 .verify/g0-baseline/reports/baseline-report.md 同哈希。保留测量数据，后续工作建议以当前派单为准。

## G0-C 改造前基线建档与缺模故障注入验收报告（Baseline Mode）

### 机器可读证据头

| 证据项 | 实测结果 |
|---|---|
| **验收模式** | `baseline`（G0-C 改造前建档与 G0 堵漏独立核验） |
| **验收范围** | ① 冻结产物哈希一致性核对；② Act 1-1A / Act 1-2 螳螂 / Act 2-2C 熔岩 / Act 2-3 夜潜兽 4 场景 768×720 改造前实拍、320px 缩略图、ACC-02 亮度量化与 C2-02~05 并排对照板；③ 运行时 4 项完整性计数器归零 + `debugRender`/`audioStats` 探针 + `/assets/models/boss_mantis.glb` HTTP 404 真实缺模故障注入；④ 独立硬件 GPU 性能基线（Act 1-2 / Act 2-2C）；⑤ 全新独立无头上下文 `file://` 直开 `dist-portable/xiaobawang.html` 基线实测 |
| **源码提交/版本** | `main` HEAD `4bb77a66b73362e869d12c66fd3719031a305bff` + 冻结工作区（含 M1 与 G0-A 改动；本轮零业务源码/资产/配置/文档改动）；Node `v26.3.0`，Three.js `0.180.0`，`@nesjs/core` `2.7.0` |
| **资产清单哈希** | `public/assets/manifest.json` 与 `dist/assets/manifest.json` 一致，SHA-256 `0f7eb9f3f750e151114d942806bc4ff7dd35e4f7762c71949fc33957c12fcd00`（51 GLB，raw `15,302,616 B`，51/51 逐文件 SHA-256 校验零偏差） |
| **构建产物哈希** | `dist-portable/xiaobawang.html` SHA-256 `e8a3a78837fd8337ce1d7a108835742be8fdcb276bab1dcd56a98a1a2f1d3b2b`（`10,893,128 B = 10.39 MiB`）；`dist/index.html` SHA-256 `ce7a13d4cdf78246edd10f7955815865f55b6c55116eceac1bcebf3ad8c80f79`；本地只读目标卡带 `ng3.nes` SHA-256 `d24b3cd86b785b3b9c10164d6299e26a33208ab6e4bb6d989acde38dc0ab6f36` |
| **浏览器与 GPU** | Playwright `playwright-core@1.63.0-alpha-2026-08-31`（来源 `C:/Users/jackynlin/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright-core`）；独立无头模式 `headless: true` 调用 Chrome `159.0.8154.113`；WebGL 渲染器 `ANGLE (NVIDIA, NVIDIA GeForce RTX 5060 (0x00002D05) Direct3D11 vs_5_0 ps_5_0, D3D11)`（`software: false`，硬件 GPU）；OS `win32 10.0.26200 (x64)` |
| **测试分辨率与 DPR** | 主 WebGL 渲染目标固定 `768×720`，`#stage` 1:1 实拍 `768×720`，`DPR = 1`；性能采样独立分轮执行且折叠调试面板（`#debug.open = false`） |
| **回放脚本与起始状态** | ① `replays/ng3-act1-1-showcase.json`（SHA-256 `8c13d1e812a8d05e3d9c1c0cdda5207afa0b04c8b4247ddbc00fd9490ef54d85`，冷启 F0）；② `replays/ng3-act1-boss.json`（SHA-256 `15f746a8bf52c22a4bc56e2a0e712de84c315e05537bf37b856a46b34a46e7a9`，V1 快照 F5040）；③ `replays/ng3-act2-full.json`（SHA-256 `1579545d077e347828917468c398c9ab38c3891be580cd75d1306cd45a5a47e5`，冷启 F0）；④ `replays/ng3-act2-boss.json`（SHA-256 `4b3ee72326ae88704203ccc6a89fda6e49813409bfe0619088e4ba1e8a4b290e`，V1 快照 F11520） |
| **实际取证帧** | 实拍帧：Act 1-1A `F1102`、Act 1-2 螳螂 `F5068`（回放 idx 28）、Act 2-2C 熔岩 `F10300`、Act 2-3 夜潜兽 `F11592`（回放 idx 72）；故障注入帧：Act 1-2 螳螂 `F5068`；硬件性能采样窗：Act 1-2 螳螂 `idx 125..375`（绝对帧 `F5165..F5415`，250 帧）、Act 2-2C 熔岩 `F10050..F10350`（300 帧）；`file://` 便携包实拍帧：Act 1-2 螳螂 `F5068`（并播放至 `F5159` 完成音频与存读盘测速） |
| **自动检查与计数器结果** | 正常实机 4 场景 `window.fc.integrity` 全归零（`missingRequiredModels=0`、`placeholderReplacements=0`、`bindingFailures=0`、`unrecognizedRequiredEntities=0`、`errors=[]`）；`debugRender` / `audioStats` 探针可读；缺模 404 故障注入后 `missingRequiredModels=1`、`placeholderReplacements=1`、`errors=2`（保留 `boss_mantis` 路径与原始 `HTTP 404 Not Found` 堆栈），门禁当场判 **FAIL**；预览与 `file://` 正常轮均零 `console.error` / `pageerror` / `requestfailed` / HTTP ≥ 400 |
| **未验证事项** | 本轮为 G0-C `baseline` 模式建档，**不签署也不替代** G1~G5 任何视觉改造验收项（`ACC-01`~`ACC-20`）；未执行开/关湿地面反射差分（`ACC-04`）、调光三图对照（`ACC-05`）、Act 3 实机与大黄金虫（`ACC-11`）、1800 帧四场景硬件长稳压力采样（`ACC-16`）、60 秒音频长稳（`ACC-17`）、10 项真人极限压测（`ACC-14`）及 3 份独立新写跨关 AI 脚本（`ACC-18`）；未修改 `docs/c2-render-baseline.md` 或 `docs/ng3-complete-ledger.md` |
| **最终判定** | **G0-C 基线建档与 G0 堵漏验证 PASS — 准予进入 G0 基线冻结与 G1 单场景验证**（改造前既有画面按 C2 视觉门禁评估为预期基线未达标，见第 2 节详述，已完整留档作后续改造对照基准） |

> 必读参考核验：开工前已直接读取本地 `temp/concepts/c2-pack/` 全部 5 张参考设定图（`C2-01`~`C2-05`），并已完成本轮 4 场景改造前实拍图与 `C2-02`~`C2-05` 的并排拼图对照（`.verify/g0-baseline/screenshots/g0-baseline-comparison-board.png`）。

---

### 1. 已验证达标项

#### 1.1 冻结产物哈希与资产完整性前置核对（PASS）

在运行任何浏览器测试前，三个独立脚本均自动核验了冻结产物完整性并 100% 匹配：

- `git rev-parse HEAD` = `4bb77a66b73362e869d12c66fd3719031a305bff`（与声明一致）；
- `public/assets/manifest.json` 与 `dist/assets/manifest.json` 完全一致，SHA-256 = `0f7eb9f3f750e151114d942806bc4ff7dd35e4f7762c71949fc33957c12fcd00`；
- 51 个 `.glb` 逐文件校验 SHA-256 零失配，raw 体积总计 `15,302,616 B`；
- `dist-portable/xiaobawang.html` SHA-256 = `e8a3a78837fd8337ce1d7a108835742be8fdcb276bab1dcd56a98a1a2f1d3b2b`，字节数 `10,893,128 B`（`10.39 MiB`）；
- 本地只读目标卡带 `ng3.nes` SHA-256 = `d24b3cd86b785b3b9c10164d6299e26a33208ab6e4bb6d989acde38dc0ab6f36`。

#### 1.2 改造前 4 场景 768×720 实拍与 ACC-02 亮度量化基线（建档完成）

通过 `vite preview` 加载 `dist/`，在 `768×720`（`DPR=1`）下确定性定位 4 组代表帧并完成左右双屏校验（`dual-*.png`）、768×720 主视口实拍（`pre-*.png`）、320px 缩略图导出（`thumb320-*.png`）与 ACC-02 亮度量化（剔除顶部 `126px` HUD，实测无额外黑边，分析区域统一为 `768×594 = 456,192 px`，公式 `Y' = 0.2126R' + 0.7152G' + 0.0722B'`）：

| 场景与帧号 | 模式 / 角色状态 | `D45` (`Y'<45`) | `P50` 中位 | `D5` (`Y'<5`) | `Y'>220` 超亮 | `mean Y'` | `P10 / P90 / P99` | ACC-02 门禁目标 | 改造前 ACC-02 现状 | 实拍证据 |
|---|---|---:|---:|---:|---:|---:|---:|---|---|---|
| **Act 1-1A** `F1102` | `ACT 1-1A / PBR` · `run` | `21.84%` | `60.26` | `0.00%` | `1.14%` | `80.45` | `36.45 / 162.93 / 223.44` | 暗调：`D45≥55%`、`P50≤42`、`D5≤45%`、`Y'>220∈[0.3%,12%]` | **FAIL**（发灰过亮） | `.verify/g0-baseline/screenshots/pre-act1-1a-F1102.png` |
| **Act 1-2 螳螂** `F5068` | `ACT 1-2 / PBR` · `slash` (`boss_hit`) | `5.64%` | `88.61` | `0.00%` | `2.88%` | `106.36` | `50.83 / 183.82 / 231.92` | 暗调：`D45≥55%`、`P50≤42`、`D5≤45%`、`Y'>220∈[0.3%,12%]` | **FAIL**（严重发亮平光） | `.verify/g0-baseline/screenshots/pre-act1-2-mantis-F5068.png` |
| **Act 2-2C 熔岩** `F10300` | `ACT 2-2C / PBR` · `climb` | `50.75%` | `44.46` | `0.00%` | `1.07%` | `63.73` | `20.83 / 143.86 / 220.30` | 熔岩：`D45≥40%`、`P50≤55`、`D5≤45%`、`Y'>220∈[0.3%,12%]` | 数值 PASS（但视觉命中斑马纹红线，见 §2） | `.verify/g0-baseline/screenshots/pre-act2-2c-lava-F10300.png` |
| **Act 2-3 夜潜兽** `F11592` | `ACT 2-3 / PBR` · `slash`（5 路弹幕） | `11.68%` | `86.86` | `0.00%` | `0.34%` | `89.29` | `35.25 / 136.00 / 191.61` | 暗调：`D45≥55%`、`P50≤42`、`D5≤45%`、`Y'>220∈[0.3%,12%]` | **FAIL**（严重发灰过亮） | `.verify/g0-baseline/screenshots/pre-act2-3-diver-F11592.png` |

- 4 场景改造前与 `C2-02` / `C2-03` / `C2-04` / `C2-05` 并排对照板已落盘至 `.verify/g0-baseline/screenshots/g0-baseline-comparison-board.png`（同步切出至本轮交付目录）。
- 4 场景均使用 `stage3d`（零 `voxel-fallback`），左右双屏对照图（`dual-act1-1a-F1102.png`、`dual-act1-2-mantis-F5068.png`、`dual-act2-2c-lava-F10300.png`、`dual-act2-3-diver-F11592.png`）确认原版 PPU 画面与 3D 重制画面处于同一模拟帧且动作/分数/血量同步。

#### 1.3 运行时 4 项完整性计数器归零与真实缺模故障注入（G0 堵漏 PASS）

| 检验轮次 | 注入条件 | `missingRequiredModels` | `placeholderReplacements` | `bindingFailures` | `unrecognizedRequiredEntities` | `errors.length` | 门禁判定 | 备注与证据 |
|---|---|---:|---:|---:|---:|---:|---|---|
| **正常 4 场景累计** | 无注入（1-1A / 1-2 / 2-2C / 2-3 实机连跑） | `0` | `0` | `0` | `0` | `0` | **PASS** | 零 console/page/request/HTTP 报错；`debugRender`（drawCalls `335~480`、triangles `211,751~533,467`、geometries `748`、textures `424`）与 `audioStats` 探针均可读 |
| **真实缺模故障注入** | Playwright 拦截 `/assets/models/boss_mantis.glb` 返回 HTTP `404` | **`1`** | **`1`** | `0` | `0` | **`2`** | **当场 FAIL**（符合预期） | `errors` 完整保留 `id: "boss_mantis"`、`path: "/assets/models/boss_mantis.glb"`、原始异常 `Error: HTTP 404 Not Found` 与调用栈；同时向控制台输出 `[integrity]` 错误；视觉实拍 `.verify/g0-baseline/screenshots/fault-injection-missing-mantis.png` 显示占位环/多面体且验收门禁自动阻断 |

**结论**：G0-A 新增的 `window.fc.integrity` 四项计数器、`window.fc.debugRender` 与 `window.fc.audioStats` 探针工作完全符合 `rule-architecture-and-engineering` 契约，**彻底堵死了静默占位放行漏洞**。

#### 1.4 改造前硬件 GPU 性能基线（独立分轮采集完成，PASS）

独立执行 `.verify/g0-baseline/scripts/02-perf-baseline.mjs`（与截图完全分轮、无像素回读、折叠调试面板 `#debug.open = false`、默认双屏显示 + 内部 WebGL 画布固定 `768×720`、DPR `1`、硬件 GPU `NVIDIA GeForce RTX 5060` / `software: false`）：

| 压力场景 | 预热 / 采样帧 | 采样帧区间 | 实测 FPS | 帧间隔 `mean / P99 / max` (ms) | 漏帧 (`>25ms` / `>33ms`) | `scriptMs` `mean / P95 / P99 / max` (ms) | `over12`（采样 / `perf` 差值） | `simMs` mean | `prepMs` mean | `renderMs` mean / max | `drawCalls` mean / max | `triangles` mean / max | `geo / tex`（起→终） |
|---|---|---|---:|---|---:|---|---:|---:|---:|---|---:|---:|---|
| **Act 1-2 螳螂** | `125 / 250` | `F5165 → F5415` | `60.00` | `16.667 / 16.8 / 16.8` | `0 / 0` | `3.988 / 4.500 / 5.100 / 7.800` | `0 / 0` | `3.373` | `0.615` | `1.612 / 2.400` | `462.8 / 482` | `485,925 / 486,851` | `748→748` / `424→424` |
| **Act 2-2C 熔岩** | `150 / 300` | `F10050 → F10350` | `60.00` | `16.667 / 16.8 / 16.8` | `0 / 0` | `3.637 / 3.900 / 4.100 / 4.600` | `0 / 0` | `3.101` | `0.536` | `0.996 / 1.400` | `351.1 / 374` | `349,161 / 448,073` | `748→748` / `424→424` |

- 全程零报错、`integrity` 四项为 `0`、`geometries=748` 与 `textures=424` 稳态零增长；
- 备注：`seekElapsedMs` 为加载 V1 输入序列快照（5040 帧）/ 从 F0 快进至 F9900 的回放定位耗时（分别 `37.0s` / `35.0s`），不计入稳态渲染窗口。

#### 1.5 改造前 `file://` 便携单文件 HTML 基线验证（PASS）

全新独立无头上下文（严禁安全策略降级，外网 `http(s)://` 与 `ws(s)://` 全部 `abort` 阻断）直接访问 `file:///D:/nan-pro/xiaobawang/dist-portable/xiaobawang.html`：

- **零错误与内联自包含**：`console.error = 0`、`pageerror = 0`、`requestfailed = 0`、`HTTP >= 400 = 0`、`blockedExternalRequests = 0`；DOM 含 1 个内联 `type="module"` 入口 chunk + 1 个内联 `window.offline` 数据脚本（55 项内嵌资产），零外部 `<script src>`、零外部 `<link rel="stylesheet">`；
- **内置开源卡带开箱即玩**：冷启自动载入 `Thwaite / Mapper 0`（CRT 剧场模式），顺利推进至 `17 帧`，原版画布非黑像素 `3,755 px`；
- **本地 `ng3.nes` 实机满血运行**：通过 `#rom` 载入本地只读 `ng3.nes` 并定位至 Act 1-2 螳螂 `F5068`（实拍 `.verify/g0-baseline/screenshots/portable-file-act1-2-mantis-F5068.png` 与双屏 `portable-file-dual-act1-2-mantis-F5068.png`，画质与 `dist/` 预览版一致），`window.fc.integrity` 四项全 `0`（`errors=[]`）；
- **用户交互激活后 `AudioWorklet` 状态**（点击手柄按键解锁音频并实机播放 ~1.5s 至 `F5159`）：`mode = "worklet"`（`document.body.dataset.audio = "worklet"`，`reason = null`）、`state = "running"`、`sampleRate = 44100 Hz`、`underrun = 1`、`overrun = 0`；
- **二进制 Savestate v2 存读盘分项耗时（`file://` 环境下实测）**：
  - 网页 UI 端到端：`#save` 触发至提示 `已存盘 F5159` = **`0.6 ms`**；推进 5 帧后点击 `#load` 至恢复并完成 `draw()` = **`4.3 ms`**；至首个 `requestAnimationFrame` 绘制呈现 = **`16.8 ms`**（符合 ≤ 20 ms 门槛）；
  - 核心分项分解（`542,008 B` JSON 封装 v2 二进制快照，`localStorage` 持久化）：
    - 序列化 `core.save()`：**`0.5 ms`**
    - 持久化写入 `localStorage.setItem`：**`0.8 ms`**
    - 持久化读取 + 反序列化：**`0.2 ms`**
    - 二进制恢复 `core.restore()`：**`0.8 ms`**
    - 首正确帧步进与画布更新：**`3.8 ms`**（恢复至首正确帧合计 **`4.6 ms`**）

---

### 2. 可读性、视觉与工程问题（改造前客观差距与基线记录）

> 说明：以下视觉缺陷为**改造前既有版本相对于 C2 美术北极星（`C2-01`~`C2-05`）与 `ACC-01`~`ACC-07` 的客观差距基线**，供 G1~G4 改造逐项击破；另记录 2 项实测观察到的工程边界行为。

#### 2.1 改造前 4 场景 vs C2 标杆 5 维基线参考打分（每维 0~10，对照板见 `g0-baseline-comparison-board.png`）

| 场景 | ① 影调压黑与明暗层次 | ② 剪影锐度与菲涅尔轮廓 | ③ 湿地面反射/热光与材质 | ④ 刀光/弹幕/粒子冲击与可读 | ⑤ 42px 透明赛博 HUD | 合计 (/50) | 命中的视觉禁令 / 封顶项 |
|---|---:|---:|---:|---:|---:|---:|---|
| **Act 1-1A** (`F1102` vs `C2-02`) | 3 | 4 | 3 | 4 | 3 | **17/50** | 灰蓝平光（`D45=21.84%`、`P50=60.26`）；零湿地面反射；厚重不透明 HUD 黑蓝条 + Unicode 符号 |
| **Act 1-2 螳螂** (`F5068` vs `C2-03`) | 2 | 4 | 2 | 4 | 3 | **15/50** | 严重棚灯平光（`D45=5.64%`、`P50=88.61`）；背景管道杂乱压过 Boss 轮廓；零湿地面镜面倒影；厚重不透明 HUD |
| **Act 2-2C 熔岩** (`F10300` vs `C2-04`) | 5 | 4 | 2 | 4 | 3 | **18/50** | **周期斑马纹亮橙岩浆**（触发封顶 ≤4）；平直灰砖积木洞壁；悬台泛白无自下而上热光；攀墙主角融入暗岩壁 |
| **Act 2-3 夜潜兽** (`F11592` vs `C2-05`) | 2 | 3 | 2 | 3 | 3 | **13/50** | 灰蓝白天平光水坝（`D45=11.68%`、`P50=86.86`）；灰砖积木拱门；塑料蓝白 Boss 与亮瀑布混色；5 路红弹幕几乎不可辨 |

#### 2.2 逐项编号缺陷清单

1. **[VIS-BASE-01] 全局平光棚灯发灰发亮（Act 1-1A `F1102`、Act 1-2 `F5068`、Act 2-3 `F11592`）**
   - **证据**：`.verify/g0-baseline/screenshots/pre-act1-2-mantis-F5068.png`（`D45=5.64%, P50=88.61`）、`pre-act2-3-diver-F11592.png`（`D45=11.68%, P50=86.86`）、`pre-act1-1a-F1102.png`（`D45=21.84%, P50=60.26`）。
   - **现象与成因**：`src/remaster/index.ts` 当前使用较高全局 `scene.environmentIntensity = 0.55`、`key = 2.6`、`HemisphereLight = 0.42` 与浅灰蓝背景/管件材质，画面完全缺乏 C2 暗黑压黑影调与四层明度纵深，张力弱于原版暗黑像素对比。
2. **[VIS-BASE-02] 零湿地面平面镜面倒影与塑料/积木材质感（全 4 场景）**
   - **证据**：`g0-baseline-comparison-board.png` 第 1、2、4 行；`pre-act1-2-mantis-F5068.png`、`pre-act2-3-diver-F11592.png`。
   - **现象**：实验室钢桥、螳螂战地坪与水坝石台均呈干燥灰白/棋盘格平光，完全缺失 `C2-02`/`C2-03`/`C2-05` 标杆中标志性的湿地面水洼镜面倒影；水坝中央拱门为平直灰砖块体与亮蓝垂直幕布，未体现冷月巨坝剪影与双瀑布水雾。
3. **[VIS-BASE-03] Act 2-2C 岩浆命中周期斑马纹黑名单，悬台无热光反差（`F10300`）**
   - **证据**：`.verify/g0-baseline/screenshots/pre-act2-2c-lava-F10300.png`、`thumb320-act2-2c-lava-F10300.png`。
   - **现象**：虽然暗洞壁使 ACC-02 数值落在熔岩区间（`D45=50.75%, P50=44.46`），但底部岩浆为大面积均匀高亮的周期橙黄波浪斑马纹，明显背离 `C2-04` 黑曜石裂隙暗壳熔岩；钢台顶面泛白无自下而上橙红热光反射；右侧攀墙隼龙几乎与深褐岩壁融为一体，320px 缩略图下辨识度极差。
4. **[VIS-BASE-04] 角色与 Boss 剪影、图底分离及弹幕可读性不足（320px 缩略图实证）**
   - **证据**：`thumb320-act1-1a-F1102.png`、`thumb320-act1-2-mantis-F5068.png`、`thumb320-act2-3-diver-F11592.png`、`dual-act2-3-diver-F11592.png`。
   - **现象**：① `1-1A` 隼龙暗蓝躯干紧贴深色背景钢梁，猩红围巾几乎不可见；② `1-2` 螳螂机甲身后的亮色铜管与培养舱直接打散其轮廓剪影，胸腹缺乏炽红弱点核心焦点；③ `2-3` 夜潜兽呈亮蓝白涂装，上半身与亮蓝瀑布混色，且同帧实存的 5 颗 `boss_projectile` 弹幕在 3D 画面中缩成脚底一团模糊粉光，致命弹幕可读性严重不达标。
5. **[VIS-BASE-05] 顶部 42px（126px）为厚重不透明渐变蓝黑栏，且含非受控文本/符号图标（全 4 场景）**
   - **证据**：`pre-act1-1a-F1102.png` 等 4 图顶部 126px；`src/ui/hud.ts`。
   - **现象**：现行 `#hud` 以不透明渐变 `#07131f → #14283a → #080d19` 整块遮盖顶部 17.5% 画面，截断 3D 场景向上自然延伸，并使用 Unicode 字符 `⚔`、`✦`、`龍` 等替代受控极简赛博矢量图标，且非 Boss 房间仍固定绘出空 `BOSS` 灰条（未清晰区分“未出场”与“真实归零”）。
6. **[ENG-OBS-01] `src/main.ts` `run()` 互斥锁在高频连点/脚本紧邻触发时静默丢弃点击**
   - **复现**：`03-portable-file-baseline.mjs` 首次测试中，在 `#save` 更新 `warn` 文本后未等待 `run()` 的 `finally { busy = false; draw(); }` 结算便立即触发 `#step`，`run()` 命中 `if (busy) return;` 直接忽略该点击。
   - **影响**：真人手速较快或在存盘/读盘/步进间快速连按时可能出现偶发按键吞操作（非本轮阻断项，已记录供后续 UI 防 Bug 压测 `ACC-14` 重点加固）。
7. **[ENG-OBS-02] 音频初始化过渡期记录 1~3 次 `AudioWorklet` 缓冲 `underrun`**
   - **证据**：`capture-and-integrity.json`（预览轮累计 `underrun=3, overrun=0`）、`portable-file-baseline.json`（`file://` 轮 `underrun=1, overrun=0`）。
   - **说明**：系音频激活/快进回放 seek 切换瞬间环形缓冲清空重建所致，稳态播放下 `overrun=0` 且 `state="running"`；后续 G5 `ACC-17` 60 秒长稳测试需单独剔除首启切帧并监测稳态增量。

---



## G0-A 资产基准

51 GLB · raw 15302616 B · gzip level 9 + Base64 8726196 B（逐文件，不含 HTML 与清单）· 51 个 SHA-256 与构建前一致，增量 0 B。

manifest SHA-256 0f7eb9f3f750e151114d942806bc4ff7dd35e4f7762c71949fc33957c12fcd00

### Raw 前十（前两项超过 1 MiB）

- boss_mantis 1484676
- ryu 1362092
- chamber 1000320
- boss_night_diver 887760
- canyon_backdrop 758536
- gunner 738404
- guard 724416
- specimen 722256
- lab_backdrop 625376
- sand_trap 435012

### 契约表

尺寸为 NES 像素实测 XYZ，+X 向前，+Y 向上，+Z 朝相机。ryu 高度 32–34，boss_mantis 高度 64–78，七种地形机关按 hazards.ts 校验。floor_deck 逻辑顶面 Y=0，几何最高点 Y=0.1596834。其余实测尺寸供冻结参考。

|ID|必需节点|必需材质|锚点|XYZ|raw B|gzip+Base64 B|
|---|---|---|---|---|---:|---:|
|ryu|pelvis torso head swordPivot swordBladeNormal swordBladePower scarfTail1 scarfTail2 scarfSeg1 scarfSeg2 scarfSeg3 scarfSeg4 scarfSeg5 contactShadow armL forearmL legL shinL armR forearmR legR shinR|blueSteelBlade ionEdge giltRune|actor center, pelvis y=-1|51.546 × 33.1 × 11.211|1362092|677548|
|guard|pelvis torso head armL forearmL legL shinL armR forearmR legR shinR|—|actor center, pelvis y=-1|16.267 × 33.62 × 12.831|724416|316716|
|crawler|piston-1_-1 foot-1_-1 piston-1_1 foot-1_1 piston1_-1 foot1_-1 piston1_1 foot1_1|—|model pivot (0,0,0)|30.18 × 14.76 × 15.71|357124|135992|
|flyer|wingL wingR|—|model pivot (0,0,0)|15.339 × 11.014 × 26.074|322968|151872|
|gunner|pelvis torso head armL forearmL legL shinL armR forearmR legR shinR|—|actor center, pelvis y=-1|16.267 × 33.62 × 12.831|738404|320488|
|boss_mantis|pelvis thorax chest head armL armR legL legR shinL shinR scytheL scytheR weakCore wingL wingR|weakPulse plasmaCut|pelvis at origin; sole Y = -38.0669|74.195 × 75.384 × 44.278|1484676|700760|
|container|runes|—|model pivot (0,0,0)|13.675 × 13.675 × 11|132224|61264|
|pickup_orb|—|—|model pivot (0,0,0)|13.675 × 13.675 × 8|107868|52700|
|ninpo_shuriken|—|—|model pivot (0,0,0)|12.229 × 12.229 × 1.413|60108|37492|
|ninpo_windmill|—|—|model pivot (0,0,0)|21.02 × 21.541 × 1.413|57564|37008|
|ninpo_fire_dragon|—|—|model pivot (0,0,0)|19.283 × 12.152 × 12.631|135228|63260|
|ninpo_fire_wheel|—|—|model pivot (0,0,0)|26.97 × 26.97 × 1.732|93484|32388|
|ninpo_vacuum|—|—|model pivot (0,0,0)|15.756 × 27.889 × 0.989|57536|35736|
|chamber|specimenBody|—|8x8 tile center|8 × 8 × 8|1000320|652568|
|specimen|—|—|model pivot (0,0,0)|18.814 × 26.339 × 10.6|722256|549996|
|floor_deck|—|—|top center|32 × 30.66 × 23.5|319508|289272|
|steel_girder|—|—|model pivot (0,0,0)|31.8 × 32 × 8.5|141804|109628|
|wall_block|—|—|model pivot (0,0,0)|15.98 × 7.98 × 5.275|38280|28656|
|overhead_pipe|—|chrome|model pivot (0,0,0)|32 × 9.44 × 9.72|42028|29164|
|copper_pipe|—|—|model pivot (0,0,0)|32 × 8.04 × 8.22|98716|95960|
|valve|—|—|model pivot (0,0,0)|14.86 × 16 × 12.3|135476|109292|
|bracket|—|—|model pivot (0,0,0)|7.8 × 6.09 × 5.8|38420|28332|
|lab_backdrop|—|—|model pivot (0,0,0)|130 × 224 × 37.3|625376|202312|
|crt|—|—|screen plane|233 × 218 × 27.5|329692|205072|
|fg_truss|—|—|model pivot (0,0,0)|97.005 × 29.442 × 6|78700|47320|
|door_airlock|—|—|door seam center|56.18 × 64.18 × 7.59|102984|41532|
|boss_arena_act1|—|—|model pivot (0,0,0)|300 × 288 × 69|279636|92284|
|boss_night_diver|root body head weakCore armL armR clawL clawR legL legR tail tail1 tail2 tail3 tail4 tail5 thruster elbowL elbowR shinL shinR footL footR|sonar arc ember|body at origin, sole Y = -33, weakCore (11,12,0)|72.154 × 67.094 × 47.04|887760|387476|
|canyon_floor|—|—|top center|32 × 30 × 24.498|215336|188896|
|canyon_wall|—|—|model pivot (0,0,0)|32 × 31.95 × 19.498|320756|314064|
|dam_bridge|—|—|top center|32.012 × 30 × 23|177712|151016|
|waterfall_column|flow|cascade|model pivot (0,0,0)|24 × 64.711 × 10.02|204592|161804|
|canyon_backdrop|—|cascade|model pivot (0,0,0)|315.441 × 226.393 × 82.49|758536|535708|
|boss_arena_act2|—|cascade|model pivot (0,0,0)|127 × 170.5 × 39.5|323084|253716|
|moving_platform|—|—|top center|32 × 8.4 × 23|97360|38756|
|falling_rock|—|—|model pivot (0,0,0)|15.448 × 15.776 × 13.393|194260|177856|
|canyon_ninja|pelvis torso head armL forearmL legL shinL armR forearmR legR shinR|—|actor center, pelvis y=-1|27.247 × 30.4 × 12.6|200336|85384|
|turret|yaw barrel muzzle|—|base center|24.45 × 15 × 18|128124|62044|
|jet_trooper|pelvis torso head armL forearmL legL shinL armR forearmR legR shinR|—|actor center, pelvis y=-1|24.163 × 30.4 × 12.6|231824|106592|
|pickup_heal|—|—|model pivot (0,0,0)|6.9 × 10.75 × 7.065|86152|42080|
|pickup_ninpo|—|spirit|model pivot (0,0,0)|10.1 × 10.6 × 2.6|65280|32476|
|pickup_1up|—|—|model pivot (0,0,0)|14.222 × 11.6 × 2.483|81224|41036|
|pickup_sword|—|—|model pivot (0,0,0)|13.678 × 13.678 × 1.49|59792|31976|
|pickup_invincible|—|—|model pivot (0,0,0)|10.206 × 13.254 × 2.38|64992|33200|
|desert_floor|—|—|top center|32 × 30 × 24.5|107532|70888|
|cavern_floor|—|—|top center|32 × 30 × 24.5|211584|152468|
|cavern_wall|—|—|center|32 × 32 × 19.5|211568|152428|
|spikes|—|—|bottom center|16 × 16 × 14|204564|110568|
|spike_ball|wheel|—|center|16 × 16 × 16|183096|72820|
|sand_trap|jawL jawR|—|center|16 × 16 × 14|435012|213264|
|lava_geyser|swirl|—|center|16 × 24 × 14|265252|205068|

### 离线剪影

按行 ryu / guard / gunner / crawler / flyer / canyon_ninja / jet_trooper / turret / boss_mantis / boss_night_diver。按列为正面、侧面、45°、侧面姿态。每 NES 像素对应 3 px。第 4 列前五行调用 pose.ts 第 4 帧合成输入，主角强化斩，其他行保留绑定姿态。无实机帧或光照签收。

## G0-B 构建基线

| 证据项 | 结果 |
|---|---|
| 验收模式与范围 | baseline · 五步构建及双产物内容审计 |
| 源码提交与版本 | main 4bb77a66b73362e869d12c66fd3719031a305bff 加既有未提交工作区，Node v26.3.0，pnpm 11.28.5，Vite 7.3.8 |
| 资产清单 SHA-256 | 0f7eb9f3f750e151114d942806bc4ff7dd35e4f7762c71949fc33957c12fcd00 |
| 便携构建 SHA-256 | e8a3a78837fd8337ce1d7a108835742be8fdcb276bab1dcd56a98a1a2f1d3b2b |
| 浏览器、GPU、分辨率与 DPR | 本轮未启动浏览器 |
| 回放脚本、起始状态、取证帧 | 未进行实拍或独立回放 |
| 自动检查与计数器 | 5 项退出码全为 0，双产物内容检查通过，运行时四项计数器未采样 |
| 未验证事项 | file:// 实机、视觉与硬件性能由独立验收覆盖 |
| 最终判定 | G0-B 构建及静态审计 PASS，仅供基线建档 |

### 1. 已验证达标项

已直接查看 C2-01 至 C2-05。构建前清单匹配，51 个 GLB SHA-256 全部匹配。按表中顺序单次执行。

| 命令 | 退出码 | 摘要 |
|---|---:|---|
| pnpm typecheck | 0 | tsc --noEmit 无诊断 |
| pnpm test | 0 | 5/5 文件，23/23 测试通过，0 跳过，96.30 s |
| pnpm smoke | 0 | thwaite、driar、240pee、annalog、robo 覆盖 Mapper 0/1/2/4/3 |
| pnpm build | 0 | 297 模块，1.20 s |
| pnpm build:portable | 0 | 296 模块，1.67 s |

```
[portable] 10893128 bytes, 1 entry, 4 approved ROMs, 51 models, SHA-256 and inline checks passed
```

dist-portable/ 仅含 xiaobawang.html，10893128 bytes，10.388496398925781 MiB。dist/ 共 167 文件，合计 17866205 bytes，含 108 个 JS。以下为入口及清单。

| 路径 | bytes | SHA-256 |
|---|---:|---|
| dist/assets/index-B9ggmfGf.css | 4272 | c1c9349537877aa034fe2a8bbea16e7678f31aa16699da4018382e9263ec80da |
| dist/assets/index-BX2CoDlq.js | 1627520 | b097b0485272599b26c2278376cd3414bc430c0044549a9741acade8164c1413 |
| dist/assets/manifest.json | 129930 | 0f7eb9f3f750e151114d942806bc4ff7dd35e4f7762c71949fc33957c12fcd00 |
| dist/index.html | 6133 | ce7a13d4cdf78246edd10f7955815865f55b6c55116eceac1bcebf3ad8c80f79 |
| dist/roms/manifest.json | 1248 | b5c1964138e3e01122d482a1d6d7f81f8e228576139a0429375c25a0332c0ffe |

解压 window.offline 全部 55 项，路径集合、SHA-256 与静态文件字节全部一致。仅含 51 个 GLB 和 thwaite、driar、240pee、annalog 四个许可 ROM。robo 仅用于 smoke。对两个产物、长 Base64 及可识别 gzip 数据（各含 6 份传送预设）检查非白名单 iNES 头和目标商业卡带内容。核实本地目标 SHA-256 后，从头部后按 256 字节分块，选取至少 32 种不同字节的 936 个去重块比对，完整卡带和这些片段均无命中。此结果限于检查范围。未复制商业数据。

### 2. 可读性、视觉与工程问题

静态主 JS 大于 Vite 的 500 kB 警告阈值。构建成功，无视觉变更。未修改源码、资产、测试、docs 或 scripts，未提交或推送。



## G0-B 模拟与回放基线报告

2026-12-31 · 模拟与全关逆向工程师 · 供队长冻结 G0 基线

**G0-A 双跑 26/26、单测 23/23、冒烟 5/5 通过。** R07～R13 没有内置终帧预期值。G1 可以使用已有龙剑和螳螂状态，打击定位、反射平台和历史重置仍需补齐。Act 3 已确认 3-1A 入口，尚未完成地形和实体映射。

本报告整理上一轮 G0-A 实测。G0-B 只读复核 13 份 JSON 原始字节哈希，均与 G0-A 相符，并重新核算断点和快照信息。未重跑模拟、单测或冒烟。字段审计以 G0-A 当时的代码为准。已查看本地 C2-01～05。报告不签署 ACC-01～20，不包含浏览器、双屏同步、硬件性能或便携包验收结论。

- G0-A 分支 `main`，HEAD `4bb77a66b73362e869d12c66fd3719031a305bff`。工作区有未提交变更，含未跟踪的 R07～R10、act2.ts 和 act2.test.ts，单独检出 HEAD 无法复现全部结果。
- Node.js v26.3.0，Vitest 5.1.2，项目声明 @nesjs/core 2.7.0、three 0.180.0。
- 目标卡带实测 SHA-256 为 `d24b3cd86b785b3b9c10164d6299e26a33208ab6e4bb6d989acde38dc0ab6f36`。
- G0-A 的 scripts/replay-cli.ts SHA-256 为 `1acf80a70920f535bc4147c1bf351aae79dee083917f9ba98f8658d37c5ac7ee`。

### 1. 正式回放全量基准

对每个路径独立执行两次 `pnpm replay <路径>`。每轮 98/98 条 checkpoint 通过，按脚本内帧号去重后合计 95 个关键帧，154 项字段断言通过（不计 frame）。脚本 SHA-256 按文件原始字节计算。终帧 SHA-256 由 core.hash() 对模拟核心二进制状态拼接 RGBA 帧缓冲计算。表内终帧值是两次实测的共同结果。

| ID | 路径 | 脚本 SHA-256 | 起始帧与快照 | 输入帧数 | 终止绝对帧 | 断点通过/总数 | 独立帧 | 字段断言 | 终帧 SHA-256 | expected 终帧 | 双跑 |
|---|---|---|---|---:|---:|---:|---:|---:|---|---|---|
| R01 | `replays/ng3-act1-1-acceptance.json` | `5bfaf990e60a7b5c087eda90ab51d7cdfc103b8dabaefb45f7181a235b3e0677` | 冷启 F0 | 1410 | F1410 | 22/22 | 21 | 52 | `9a3fbcfe135408aed1a48f0a976defea63150dc11af46a5c5c4c49078b10be2e` | 已匹配 | PASS × 2，一致 |
| R02 | `replays/ng3-act1-1-showcase.json` | `8c13d1e812a8d05e3d9c1c0cdda5207afa0b04c8b4247ddbc00fd9490ef54d85` | 冷启 F0 | 1200 | F1200 | 19/19 | 18 | 34 | `b5218e9ceb79bf08816d16d4577a63c40de6a43c6a044739eb084cfe4afd5b74` | 已匹配 | PASS × 2，一致 |
| R03 | `replays/ng3-act1-1-smoke.json` | `c13531a4999a8c2feda838baca831b7f9da4318a8fba910315b81cb035391b61` | 冷启 F0 | 1050 | F1050 | 12/12 | 11 | 14 | `b3c7a7a69beee5e1fa048bef88c74e8c252f1fb543b8818ed4186b32df56f5d2` | 已匹配 | PASS × 2，一致 |
| R04 | `replays/ng3-act1-boss.json` | `15f746a8bf52c22a4bc56e2a0e712de84c315e05537bf37b856a46b34a46e7a9` | V1 输入 F5040 | 510 | F5550 | 4/4 | 4 | 4 | `e86620781be448a9356189bac6eb56871805e66e45d92b345e9e527d75d137cc` | 已匹配 | PASS × 2，一致 |
| R05 | `replays/ng3-act1-full.json` | `ad3a208a639b6849179a69dd9b69a48672362cd03952de2350819a39fcc3992c` | 冷启 F0 | 6743 | F6743 | 13/13 | 13 | 16 | `930ca97eaede89208f887fc67c9c7af8e5c667685fa1a2d04d76916da43a9c85` | 已匹配 | PASS × 2，一致 |
| R06 | `replays/ng3-act1-sword.json` | `2d0e067d29adeb89a8a75276262c8e7fe71caf23804a3638805f6d6c8631c3b8` | 冷启 F0 | 1300 | F1300 | 4/4 | 4 | 4 | `bcebab2d7069d10f00b9255b798b7efe4e1e49f6041eef3e96b5ad08942721e3` | 已匹配 | PASS × 2，一致 |
| R07 | `replays/ng3-act2-boss.json` | `4b3ee72326ae88704203ccc6a89fda6e49813409bfe0619088e4ba1e8a4b290e` | V1 输入 F11520 | 1180 | F12700 | 3/3 | 3 | 3 | `0f2d47df921e4899fb30e7e4845c99e23305c1f9a77d9fab5d0e035bff3dd3a8` | 缺失 | PASS × 2，一致 |
| R08 | `replays/ng3-act2-features.json` | `478d94aed3758644fdd97a2646c5f78f82e7c0b596d66910a4a36890660bbd36` | 冷启 F0 | 1900 | F1900 | 1/1 | 1 | 1 | `7c30a952de7b4acb186788cc85ee3caecd1db5ea01faf25d927f404421f503a9` | 缺失 | PASS × 2，一致 |
| R09 | `replays/ng3-act2-full.json` | `1579545d077e347828917468c398c9ab38c3891be580cd75d1306cd45a5a47e5` | 冷启 F0 | 12990 | F12990 | 9/9 | 9 | 12 | `ccecd2934d5ae2e68bb637abd13d4a5ea0a773c7a1316c4bd3ba650b139daa3e` | 缺失 | PASS × 2，一致 |
| R10 | `replays/ng3-act2-heal.json` | `f9b6b04b6af0bf40ed17020505c878252dad66003f9af999f8daa98d76239469` | 冷启 F0 | 9480 | F9480 | 3/3 | 3 | 4 | `e32cbecd379b96d45a0380a84cffbd5a2839eda27b6176f2f0f082b292f98a1c` | 缺失 | PASS × 2，一致 |
| R11 | `replays/ng3-pipe.json` | `7f26c710276afed00d83d839f4c719abd7dec50fa446ea3d746184700f14aad2` | 冷启 F0 | 1030 | F1030 | 3/3 | 3 | 4 | `869b0d42892836bcdf3232de57d37216dde84117e2c269669710bd1db7be6ba2` | 缺失 | PASS × 2，一致 |
| R12 | `replays/ng3-regression.json` | `9b9d38af62fd56b0b13504f02f04525aeb444e7466437a26d37a1fa2ce13adc2` | 冷启 F0 | 950 | F950 | 3/3 | 3 | 4 | `43b7865bccdc856077efa0d8369df2641243c708df678a64c56331bbc20df79c` | 缺失 | PASS × 2，一致 |
| R13 | `replays/ng3-wall.json` | `ff024d6d66dd71fea931e7f4fb3bf9f87135c81677c9dd6fe751f8389e93f367` | 冷启 F0 | 1100 | F1100 | 2/2 | 2 | 2 | `eec2640e29a6a84e52a8e6c646e6acecc119d708a7c93e24c8149a28e39eb73a` | 缺失 | PASS × 2，一致 |

**冻结注意**　R01～R06 的末帧 checkpoint.hash 已与输出匹配。R07～R13 的值仅为候选基准，双跑一致无法排除两次都产生同一回归。后续若补入 expected，须重新计算脚本文件哈希。CLI 的 checkpoint.frame 相对输入起点计数，绝对终帧为起始帧加输入帧数。

#### 起始状态

两份 V1 快照仅含 version、romSha256 和 inputs，靠输入序列恢复，无 memory 字段。下表对象摘要按 UTF-8 编码的 JSON.stringify(initialState) 计算。恢复状态哈希来自上一轮独立内存探针。

| 适用脚本 | 起点 | initialState SHA-256 | 起始 core.hash() |
|---|---|---|---|
| 除 R04、R07 外的 11 份 | 冷启 F0 | 无 | `a2cfc484634eaf124b0804885093246ea7fa4f2fea5387f4b326d8d7e1f29363` |
| R04 | F5040 | `871aa4bf2741da45354e3da5611488d50e84ee4a207282faa3cfe3dcd65d9ed0` | `b59b527484c3249045c0877973cb2b8455ec75dc061d12a88c62ea33a5879c21` |
| R07 | F11520 | `c1874aa883dfa13c475f527f3d9910180ee1a14c25c4618af0f407a42c5d5e5a` | `6ed260df9408ec013a89304447216a8e2a7fb98adda290a5d50ca8248f56df70` |

### 2. 单测与多 Mapper 冒烟

**单测 PASS**　执行 `pnpm test --no-cache --configLoader runner`，关闭缓存并使用 runner 加载配置。Vitest 5.1.2 于 00:09:38 开始，耗时 90.40 秒，退出码 0。5/5 文件、23/23 用例通过，0 失败，0 跳过。覆盖模拟核心、Act 1、Act 2、快照与传送，包括 Boss 死亡、结算、切章和状态恢复。

**冒烟 PASS**　执行 `pnpm smoke`。G0-A 通过进程内拦截跳过默认的 .verify/phase1/*.png 写盘，保留 Mapper、清单已有 SHA-256、颜色数量和模拟步进校验。每卡 420 帧，每 30 帧统计不同颜色，最大值须大于 2。最佳帧是首次达到最大颜色数的采样帧，哈希取 F420。Mapper 3 来自本地额外测试卡带，不扩充分发白名单。

| 卡带 | Mapper | 最佳帧 | 颜色数 | F420 SHA-256 | 结果 |
|---|---:|---:|---:|---|---|
| thwaite | 0 | 30 | 3 | `ccadf38ec1e0ba8955fb56af6f20de43bbdfb087f7641eb6fe3240eb94f3f525` | PASS |
| driar | 1 | 30 | 7 | `c79e06833df0f6ae4d1ee188ac8065df17d9005f91d6647dbabf9e222f040b83` | PASS |
| 240pee | 2 | 30 | 10 | `4daa2a88ff6e6b96ecbd08bdfc9a1325057d2aa3b7ec89cb93c3a2facde41064` | PASS |
| annalog | 4 | 300 | 4 | `9800335d46d0d96d7e3305843d165b36063ab60574780b9a6ab11009ba8bb4be` | PASS |
| robo | 3 | 30 | 6 | `8850afe680bfadde5084dd5d60b315add2c1dc13a108a80103fc6f3d89799aac` | PASS |

### 3. G1～G3 模拟契约审计

依据 src/shared/index.ts、src/emulator/ng3/ 下的 index.ts、act1.ts、act2.ts、lab.ts 和 stages.ts，以及 src/main.ts 的 refresh、advance 和回放恢复路径。以下为审计建议，尚未变更接口。共享字段与语义需由队长安排串行冻结。

| 项目 | G0-A 已有依据 | 缺口与最小补充 |
|---|---|---|
| RemasterFrameState | frame、phase、stageId、act、substage、section、theme、presentationMode、splitY、scrollX/Y、worldX、playfield、rawSprites。前两章已有专属房间表 | 可提供同帧数据。双屏实际显示帧号仍需网页端独立验证。 |
| Hero 与刀光 | x/y、worldX、facing、action、swordLevel、slashFrame、invincible。$037E 为动作，$03AE 为动画游标，$0396 为剩余节拍，$00A9 区分剑等级 1/2。slashPhase 输出 0～3，另有 slash、sword_upgrade 事件 | G1 可直接使用。应同时检查 action，非挥剑时 slashFrame 也为 0。seek 后按当前姿态恢复，避免用渲染帧累计攻击进度。 |
| Actor 与命中、击杀 | slot、typeId、kind、state、hp、x/y、facing、oamIndices。guard、crawler、flyer、gunner 的旧槽减血触发 hit，转 0x2F 时触发 hit 和 kill。主角另有 hurt | **P0**　炮台及新增敌人覆盖未证实，爆炸可能占用原槽。逐类验证后补齐事件目标身份和命中坐标，注明坐标系与取样帧。 |
| FrameEvent 与破箱、拾取 | 槽 4～7 从 container 变为 pickup 触发 break。拾取可由槽标志、装备或能量变化触发。部分 pickup、ninpo 运行时已附加 kind | **P0**　共享类型仅有 type、slot。目标消失后仅凭当前实体无法定位。补充可选 kind 和经验证的事件坐标，覆盖同帧消失与槽复用测试。 |
| 平台、湿面和熔岩 | Tile 提供 x/y、clipTop/Bottom、tile、bank、palette、semantic。桥面部分归为 rock，洞窟可识别 lava、steel、spikes。2-2C 对 Y≥208 且扫描线 scrollY=434 的熔岩遮挡有专门处理 | **P0**　缺少可踩顶边、连续水平区间和反射层标识。由模拟岗验证顶边、范围、坐标系及层身份，再由渲染岗按房间与层配置湿润度。不能从 rock、主角高度或图块原点推算碰撞面。2-2C 干台禁用湿面反射。 |
| BossState | 螳螂、夜潜兽已有 id、hp/maxHp、phase、hitFlash、x/y、facing、parts，另有 boss_hit、boss_kill。$00A8 为 HP，存活读 $0395，归零后读 $00BF，$043D 为闪白，$052D/$05A5 为位置 | 前两场可用。死亡阶段 0x80→0x40→0x20，逻辑控制器可能晚于本体消失。以 parts 和本体实体判可见性，不能仅凭 boss 非空重绘本体。 |
| HudState 与忍术 | 有分数、生命、时间、忍术量和上限、主角 HP、剑级、忍术类型、Boss 名称及可空 HP、unverified。夜潜兽结算有专门读数 | **P1**　equipment 索引 1、2 都映射 fire_dragon，奖励表区分 fire_up 和 fire_dragon。联合装备、弹道、消耗和 HUD 图块核实。区分未验证、未出场和真实 0 HP。 |
| 切关、读盘和跳转 | transitions 依据前两章 $005F 变化生成 door_enter、stage_clear。仅 previous.frame 等于当前帧减一时做差分。refresh() 重建无前帧的状态 | **P0**　缺少供渲染端消费的重置通知。同帧读盘、相邻帧传送及 seek 不能只靠帧号识别。建议由调用方递增重置序号并标记 reset、restore、warp、seek、切房、换卡，统一清除刀光、粒子、残影和反射历史。 |

#### 回放断言缺口

**P1**　scripts/replay-cli.ts 的状态对象含 stage、mode、bossHp、sword、ninpoType。src/shared/replay.ts 的 Checkpoint 和严格 Schema 没有开放这些字段，src/main.ts 网页断言对象也未同步。建议三处串行对齐后补充房号、Boss、武器断点，并补 R07～R13 的终帧预期值。当前 R09 末帧只断言 x、y、hp、phase，房间证据来自独立探针。

### 4. G4 实机入口与后续测绘

R09 冷启逐帧输入。已通过 F11544 boss_hit、F12162 boss_kill、F12670 stage_clear 和 F12990 主角状态断点。内存探针末帧哈希与 R09 两次 CLI 输出相同。下表 RAM 为十六进制，坐标与数量为十进制。

| 绝对帧 | $005F | $0017/$0018 | phase | stageId | 模式 | 可见 OAM |
|---:|---|---|---|---|---|---:|
| 12675 | 0A | 62/52 | story | unknown | theater | 0 |
| 12739 | 0A | 4C/4E | act-card | unknown | theater | 0 |
| 12783 | 0A | 00/4E | act-card | unknown | theater | 0 |
| 12785 | 0A | 00/28 | playing | 3-1A | stage3d | 0 |
| 12990 | 0A | 00/28 | playing | 3-1A | stage3d | 6 |

**优先选 F12990 继续测绘。** F12785 已读出房名，主角仍在 (0,0)，无可见精灵，768 个图块未分类。$005F 在过场和入场均为 0A，须与状态和 HUD 联判。

- F12990 主角 (208,128)，HP 16，分数 79000。$0084/$0085 为 FF/08。扫描线 20 的 nametables[1] 索引 854、856、857 分别为 3、1、10。扫描线 50 的 CHR banks 为 [12,13,40,41,8,9,20,14]。
- 主角绑定 OAM [25,26,57,58]，剩余 rawSprites 2。可见样本 OAM 24 为 (104,25)、tile 115、attr 1，OAM 25 为 (207,114)、tile 113、attr 64，高度均为 16。
- **680 个图块未分类。** 槽 11、12、13、14、15 均为 typeId 0x31、kind unknown、位置 (0,0)、绑定 OAM 数 0。无法由此推断存在五个可见漏怪。需跟踪激活、回收和首个关联精灵。
- stages.ts 已登记 forest、末小节 3 和大黄金虫名称。当前 3-1A 由 HUD 推断，尚无 Act 3 专属房间表、地形分类、滚动规则、Boss 解析与通关事件。stage3d 标记不足以证明场景覆盖。

#### 推荐测绘顺序

1. **3-1 夜林。** 续接 F12990，逐门记录 $005F、$0017/$0018 和 HUD 三个索引。比对 $0084/$0085、逐扫描线滚动、CHR bank、palette、tile 及 OAM，确认滚动方向、固定区、IRQ、可踩面和危险区域。优先跟踪 0x31。
2. **3-1 至 3-2 基地。** 逐槽追踪 $037E+slot 类型、$03C6+slot 状态、$04E6+slot 激活与朝向、$04CE+slot 可见标志、$0516/$058E 各加 slot 的 X/Y、$03DE+slot 的生命或奖励候选值。对照 $00A7/$00A9/$00AD 与 $009F/$00CD/$00CE，验证新敌人、机关、道具、忍术及事件。
3. **3-3 大黄金虫。** 把槽 16、18～23 和 $00A8、$0395、$00BF、$043D 仅作候选，重新测绘本体、部件、HP、攻击、弹幕、闪白、死亡、净空与结算。禁止沿用前两场的阶段值作为第三场已验证事实。
4. **进入 4-1。** 保存可脱敏的输入路线，验证各房间关键帧、Boss 击杀、切章和首个可玩帧。比对连续运行、读盘与 seek，双跑后再冻结脚本、起始状态和终帧哈希。

本轮仅交付此仓库外 Markdown。未写入仓库、修改正式预期、提交或推送。未附卡带、快照、像素数据或调试转储。

## G2-B · Act 1 联调增量（工程自测，待 chapter 独立验收）

沿用 G1-C R2 曝光、主光、轮廓、线性 Bloom、384×360 单镜像和刀光主色。资产清单 3cd74de48a8e787e386492362fe290aef051b3f1c635c0d5d11c64a77583c249。以下增量仅用于 Act 1。

- 天窗光束与湿面共享 (x,宽,增益)，1-1A (88,22,10)、1-1B (142,18,9)、1-1C (166,20,10)、1-2 (104,19,14.8)。只对最底层 primary_floor 同高区段共用一次绘制。upper_bridge / ledge 的钢边厚 1.05，中心高于表面 0.12，线性自发光 (1.18,2.45,3.1)，粗糙度 0.27、金属度 0.84。
- 背墙基色再乘 1.7，ember / lab 强度 5 / 0.65，检修灯和门框导光条线性 (1.7,3.6,4)。导光条宽 2.5、离门中心 22，限 y=48–238。非 Boss 高位挥刀按弧顶高度 73–88 平滑衰减至 39%。HUD 采用独立透明画布和 Arial、微软雅黑、苹方、sans-serif 字体栈。
- 校准实拍的超亮占比变化为 F4000 从 0.049% 到 0.573%（加门灯前），F4500 从 0.155% 到 0.548%，F4930 过门从 0.120% 到 0.427%。F1155 顶部从 0.341% 到 0.0114%。
- RTX 5060，768×720，DPR 1，file://，折叠面板，预热 120 次提交后取 240 次。1-1A 首轮 51.03 fps，F862 渲染提交 517.2 ms，F864 间隔 516.8 ms。完整预跑后再测 59.997 fps、脚本 P99 4.7 ms。1-2 首轮 59.997 fps、脚本 P99 6.1 ms。三轮 over12ms 均为 0，镜像最多 1 次。首次进入卡顿待复核，不以稳态覆盖。
### G2-B 最终构建复测

- 上述 51.03 fps 属于校准过程。最终版本将 1-1 检修灯调整为横管 39×3.9、竖管 2.2×29，随墙体运动。补光后过门 F1970 超亮 0.381%。预热覆盖实际暗调材质与无阴影镜像变体，沿用 1-2 已有的 60 Hz 抖动保护至 Act 1 实验室。无额外游戏帧镜像，无物理与输入脚本改动。
- 相同硬件和采样口径。1-1A F784–1023 首轮 59.997 fps，脚本 mean/P95/P99/max 为 4.513/5.0/5.3/5.5 ms。完整预跑后 F783–1022 为 59.999 fps，4.215/4.8/5.0/5.4 ms。1-2 回放索引 124–363 为 59.997 fps，4.088/4.6/4.8/6.2 ms。各轮 240 次提交对应 240 次 RAF，over12ms=0，间隔最多 16.9 ms，镜像最多 1 次。预热前的首次打开耗时及 ACC-16 长测另验。
- 便携文件 9,188,698 B，SHA-256 d1b68775c98c90539ae5578f98d5ec3e488803582118d93188751d7e11d7220c。静态目录 167 文件、14,339,671 B，排序清单 SHA-256 df05b1c3f95d2c7241f0211e89f64ec75899338d5cb59edcaf61af46a8eed6e9。
### G2-R2B · Act 1 集成参数增量（2026-12-31，待独立复验）

- 本次取代 G2-B 的横竖白管与宽门灯。墙柱红色警灯在培养舱投影范围内避让，气闸仅保留窄青缝。1-1A/B/C 光束向量分别为 (88,24,18)、(142,18,13)、(166,23,18)，1-2 保持 (104,19,14.8)。竖井单独使用深度 −19 的斜向投光灯，带阶梯罩、格栅与径向衰减，绑定体积光轴线。未提高全局曝光或 Bloom。
- 上桥和短台的钢缘使用线性 RGB (0.105,0.195,0.248) × (0.52 + 0.48 × 倒角 + 0.32 × 局部光照)，结合板缝。底层湿面继续以模拟地坪为准，镜像上限一次。1-1 飞行器前移到 z=16 并按 1−16/D 补偿透视，沿用模拟锚点。
- 共用培养舱的 serum 保留透明混合、关闭深度写入，opacity 0.46，发光强度走廊和竖井 0.55、Boss 房 0.43。serum-v1 变体按修正圆柱法向与视线夹角调节光程，三次方压暗两侧，叠加窄冷色侧辉。Boss 本体材质不变。
- 过门以 PPU 实显为准。全黑同步清 HUD，主战区空白时保留顶部 42 行 HUD 并停镜像。采用上游冻结清单 e395230950001df481100a08e7331ef843bc2ab9e20b749435d56b64c4ff33ab。

- RTX 5060 D3D11，HeadlessChrome 159，file:// 离线，DPR 1，768×720，折叠调试，截图和性能分轮。每次预热 120 帧后采 240 帧。1-1A 首轮和预跑后均为 F783–1022，分别为 59.999、59.997 fps，脚本 P99 为 5.0、4.8 ms，最大值 11.2、5.2 ms。1-2 索引 124–363 为 59.997 fps，P99 4.8 ms，最大 5.6 ms。三窗均为 240 次 RAF，over12ms=0，镜像最多一次，最大间隔不超过 16.9 ms。未覆盖启动前编译耗时与 1800 帧长测。
- 19 个 Act 1 战斗样本 D45 最低 69.723%，P50 最高 28.51，D5 最高 17.586%，Y′>220 为 0.360%–0.871%。另记可见过门 F4930 高光 0.125%，该帧模拟层未提供地坪，待复核。
- 静态目录 167 文件共 13,644,115 B，排序清单 SHA-256 866dde0ff1c3444ef5250cf912c219470c0fafabea5f31fc27651151b4289fac。便携 HTML 8,625,862 B，SHA-256 98ba38a92b19a15a1e94c8ee890353e08e52ff4ec1d0f63e3f9e2f8681c376e9。

### G2-R2C · 过门复测候选（2026-12-31，待 G2-C R2 独立验收）

- 本次采用模拟层更新，渲染、HUD 和冻结资产均未改动。F4930 仍为 1-1C，地坪 0..255 @210、槽 6 粉色容器绑定 OAM 7/38，镜像一次，Y′>220 占 0.442%，右侧 Boss 红条像素为 0。F4931 双屏全黑，F4932–4950 连续 19 帧仅 HUD，F4970 恢复 1-2。
- F1155 旧差异由 Canvas 2D 读回历史触发。相同状态下，四次预读与 CPU 路径均逐像素匹配旧 dist，和旧便携 HUD 相差 33,704 像素，最大通道差 101。新默认采集的合成图仍有 4 像素相差 1 级，统一预读并重绘后 HUD 一致。性能沿用 G2-R2B。
- 静态目录 167 文件共 13,644,750 B，排序清单 SHA-256 186e86e630acf0af618d8f6bf1ea1dc258f46ab7991a32e0e92aa32378393425。便携 HTML 8,626,497 B，SHA-256 382671c9f24866129f664c447033140de49058f78cc2b91b5964604312d4701b。

## G3-B Act 2 渲染参数冻结候选

沿用 s28#1 模拟层与 s29#1 的 19 件 Act 2 模型，public/assets/manifest.json SHA-256 为 631dac247ecb0dbf6f9d3b8b1c136a69d38fcc661376353b23c7068fb7c07513。仅渲染自测，独立验收另行记录。

- 2-1 与 2-2A 至 D 无镜像。地形粗糙度 0.89、环境强度 0.12，远壁另用 0.87、0.09。洞窟 Bloom 强度 0.18，峡谷与水坝 0.215。
- 2-2C 以实机 clipTop 208 为液面边界，遮罩深度 -0.99w。双尺度裂隙频率比 2.58，三层 FBM 调制热度，液面上方 16 单位加色热雾。
- 2-3 月心 (128,96,-165)，半径 33，瀑布雾带 z=-54，透明度 0.15 至 0.23。夜潜兽环境强度 1.25，冷银蓝轮廓上限 0.46。红镖绘制顺序 100，保留镜像层。仅 primary_floor 允许一次镜像，侧台只做裂石高光。
- 微调记录。洞窟底面热光仅在 2-2 打开，岩壳系数 0.084，远壁裂隙随视差平移，2-2C 的远壁增益降至 0.055，其他洞窟 0.9。液面暗壳用 768×720 最下 96 行 R′<128 作为显示端代理量。2-1 天体半径以天空 UV 0.026 至 0.027 过渡。
- 切门和结算以 renderedFrame 的 HUD 以下像素为准。Act 2 战区全黑时清空 3D 并重置历史，仍由 HUD 自身判断整帧全黑。Act 1 的竖井出口特判不扩展到 Act 2。

### G3-B-R2 · 全卡带调度和 Act 2 局部校准

- 所有卡带在 1×、回调间隔偏离 1000/60 ms 小于 1 ms、累积债务位于 [0.94, 2.06) 时执行一步，扣除一个完整模拟步并保留余额。窗外沿用原有累积上限与整步追赶。
- 2-2C 液面裂隙过渡为 0.047 至 0.116。交叉点叠加 0.42 倍 core × heat 的平滑峰值（0.55 至 0.94），线性金橙色为 (7, 4.6, 0.55)。按 F7800、F10300 各自前后 1 帧复查高光与底部 96 行暗壳。
- 洞窟远壁缓存键 cavern-wall-v3，纵向噪声频率从 0.021 提至 0.038，暗红余烬上仅在熔融度与局部噪声均高时点亮。2-3 双瀑雾带中心 y=-96 ± 5，宽 96、高 18 至 28，透明度 0.08 至 0.16，镜像层与 HUD 不变。

### G4-B · 暗林、外堡与双体大黄金虫

- 资产清单 SHA-256 为 1b3b2805acef6a51f5f95b00c0c6cb25cfe5d987ec3a3c9ee52429ae900095a5。旧 51 项 10,613,560 B，新增 12 项 2,208,024 B，共 63 项 12,821,584 B。最大单件 795,484 B。沿用资产组 G4-A 构建，构建前逐件复核文件名与散列。
- Three 0.180.0 下 Act 3 的环境、半球、主光、轮廓、曝光分别为 0.22、0.23、1.51、2.76、0.87。Bloom 阈值、强度、半径为 0.9、0.21、0.14。forest-v2 单独缓存材质，林地上表面按法线和位置调制苔色。两组探照灯起于 (34,56)、(223,56)，光束与水纹随模拟帧推进，远林随 worldX 偏移。
- 三个场景根节点均为 (128,0,0)。3-3A 直接使用外堡的三层台面，仅 y=210 钢地坪使用 384×360 半浮点单次镜像，纵向压缩 5.8，副台 y=162、130 不生成镜面。双虫前移 20 单位并按默认相机透视缩放以保持中心，弹体优先绘制于特效上层。4-1A 入口复用四盏井道灯及透明 HUD。
- 传送点以各自章节回放 F−1 的 v2 状态为准，清零 RGBA、音频、像素暂存和扫描线副本，载入后执行一帧原始输入。生成器逐项复核完整状态与哈希。六房目标帧依次为 12990、17100、18880、20400、22120、22990。本节仅登记渲染参数，验收与版本签收另计。

## G4-B R2 · Act 3 专用光照

- forest_backdrop、base_backdrop、boss_arena_act3 在基础色 ×0.14 后乘 1.18，粗糙度 0.92，环境反射 0.12。分离自发光后，按 RGB 分量 L/(1+kL) 压缩斜面受光，k=(38,22,30)。定向背光 1.82，敌兵与双虫 Fresnel 上限 0.56、系数 2.45。主角与道具保留原曲线。
- 夜林双束由 (4,-18)、(251,-18) 投入，扩散宽度 2+15h，雾量 ×0.71。波峰在 1.66–1.96 平滑提亮。基地与竞技场扩散宽度分别为 2+23.2h、2+22h，暗罩细缝中心 x=34/223，y=63/54，灯芯 ×2.4。基地复用百叶灯条偏移 (0,0.54,0.02)，灯条/踏板发光 6.2/6。竞技场信号材质 5.8。
- 曝光 0.87，Bloom 阈值 0.9、半径 0.14，夜林/基地/竞技场强度 0.135/0.165/0.21。沿用单次主地坪镜面。19 个激活帧高光 0.505%～2.206%，夜林和基地 P50 为 25.80～29.95，D45 为 71.335%～77.645%。副台 0 px 为关闭 Bloom 隔离后测值。版本与取证见 G4-B-R2.md。
