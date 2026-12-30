# 小霸王 · FC/NES 2.5D PBR 重制工坊

纯前端 NES 播放器。左侧显示 256 × 240 原生画面，右侧显示同一帧的 CRT 剧场、Act 1-1A 高清舞台或 CHR 体素场景。两侧共享一个模拟核心和一套手柄输入。

## 启动

使用 Node.js 26、pnpm 11 和支持 WebGL2 的浏览器。在工程根目录运行

```powershell
pnpm install --frozen-lockfile
pnpm build:assets
pnpm dev
```

打开终端输出的回环网址。已有 public/assets/models 时可直接启动。资产脚本使用 TypeScript、Three.js、glTF Transform 与 pngjs 离线导出 GLB，不需要 Blender。

## 加载卡带

- 开发模式点击「忍者龙剑传 3」读取下列本地路径。点击「示范回放」可自动载入并播放 1200 帧实战脚本。
- 静态版先用「打开卡带」或拖放载入本地 ROM，再点「示范回放」。输入脚本已编入网页，商业卡带不在构建产物中。
- 支持拖入 .nes 或无密码 .zip，ZIP 取首个非 __MACOSX 目录的 .nes。通用卡带默认使用 CRT 剧场，可点「CHR 体素」切换。兼容范围取决于核心支持的 Mapper 和卡带版本。
- 「内置卡带」提供 Thwaite、Driar、240p Test Suite、Annalog，分别为 Mapper 0、1、2、4。来源和许可见 [manifest.json](public/roms/manifest.json)。Mapper 3 冒烟另读本地 `temp/NES/games/Robo-Ninja Climb.nes`，见[许可核查](docs/mapper3-audit.md)。

```text
temp/NES/gamegame-unzipped/忍者龙剑传3 - 黄泉方舟(简)[Peacock Wang](JP)[ACT](2Mb).nes
```

重制适配器匹配 Mapper 4、PRG/CHR 各 128 KiB 的指定版本，SHA-256 为 `d24b3cd86b785b3b9c10164d6299e26a33208ab6e4bb6d989acde38dc0ab6f36`。请勿提交商业 ROM、本地存档或本地卡带目录。

## 操作与观察

| 操作 | 键盘 |
| --- | --- |
| 移动 | 方向键或 WASD |
| B 攻击 | Z 或 K |
| A 跳跃 | X 或 J |
| Start | Enter |
| Select | Shift |

屏下手柄可按住操作，回放时亮灯显示脚本实际按键。首次点击或按键启用 44100 Hz Web Audio，可静音或调节音量。布局支持并排、上下、仅原版、仅 3D。默认动作视角用于核对像素位置，近景、偏航、俯仰和缩放改变投影，一键复位恢复默认视角。

- 「开始录制」保存起点快照，停止时下载包含初始状态与输入的 JSON。仅加载可信存档和回放。
- 「导入脚本看他玩」或拖入 JSON，网页校验格式与 ROM 指纹。支持暂停、单帧、0.5x / 1x / 2x / 4x、重播及进度条定位。断点按模拟帧逐一验证。拖动定位会从起点重建，耗时随帧数增长。「复位」退出回放并冷启动。
- 「存盘」保存一个页面内快照，「读盘」重建后暂停。刷新或换卡会清除快照。
- 展开「实时观察」查看 PPU 卷轴、实体、八组 CHR Bank 与图案表、32 色调色板、64 项 OAM 和关键 RAM。

## AI 编写与验证输入

先读[输入格式](docs/input-format.md)与[Act 1-1 测绘](docs/ng3-act1-1-mapping.md)。以下命令生成一份可继续修改的短脚本，冷启动后两次按 Start，向右跑并在 F781 攻击。帧号从 1 开始，区间含两端，重叠按键按位合并。

```powershell
node -e "const fs=require('node:fs'),r=require('./replays/ng3-act1-1-smoke.json');r.frames=790;r.inputs=r.inputs.filter(i=>i.from<=790).map(i=>({...i,to:Math.min(i.to,790)}));r.checkpoints=[{frame:788,event:'kill',score:100}];fs.mkdirSync('.verify',{recursive:true});fs.writeFileSync('.verify/my-run.json',JSON.stringify(r,null,2))"
pnpm replay .verify/my-run.json
pnpm replay .verify/my-run.json
pnpm replay replays/ng3-act1-1-showcase.json
pnpm replay replays/ng3-act1-1-smoke.json
```

核对两次 PASS 的终帧 SHA-256。修改 inputs 时先检查目标帧的动作、事件与分数，再加入预期断言。可用 `pnpm replay .verify/my-run.json --dump-frames '775,785,788' --probe` 获取 PNG 和扫描线信息，注意会覆盖 .verify/phase1 同名文件。网页载入同一 ROM，导入 .verify/my-run.json 并核对终帧与断点计数。其他卡带录制可用 `pnpm replay 文件.json --rom public/roms/driar.nes` 等对应路径。

主展示脚本 F788 击杀、F814 抓管、F827 破箱拾取、F1050 攀墙、F1200 踏上抬升甲板，预期 19 项断点通过、HP 16、得分 1100。F840 在展示脚本为抓管，在冒烟脚本为跳跃，比较截图请同时记录脚本名。

## 检查与静态部署

```powershell
pnpm typecheck
pnpm test
pnpm smoke
pnpm build
pnpm exec vite preview --host 127.0.0.1
```

完整测试需上述两份本地卡带。将 dist 内容部署到 HTTPS 站点根目录，或在 localhost 预览。开发路由 /__local-rom/ng3 仅在本地开发服务器可用。

## 渲染与资源

- `src/main.ts` 逐帧提交输入，读取同一核心的 RGBA、音频与调试快照。倍速只调整调度，设备负载会影响实际速度。
- `src/remaster/index.ts` 根据扫描线图块与 OAM 显示舞台。顶端 42 行取原始图像。地形按连续同类格合并，银管、铜管、舱框和砖墙分别投影。专模需有可见 OAM，未加载时按索引补画体素。未知背景和其余精灵采样真实 CHR。分类与姿态属于视觉近似，不参与碰撞或移动计算。
- `scripts/build-assets.ts` 生成 14 个 GLB。材质内嵌 256 × 256 Albedo、Normal 和 ORM，ORM 的红、绿、蓝通道依次保存环境遮蔽、粗糙度和金属度。替换模型时保留命名关节和本地坐标约定。
