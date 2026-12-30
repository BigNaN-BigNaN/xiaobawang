# FC 输入和回放 v1

在仓库根目录使用 Node 26、pnpm 11。运行 pnpm install、pnpm dev，访问终端给出的回环地址。阶段 1 的 HTML 仅暴露 window.fc。开发态读取示例

```js
const rom = await fc.loadCartridge(await (await fetch('/__local-rom/ng3')).blob())
const core = await fc.createCore(rom)
core.step(8)
console.log(core.rgba,core.audio,core.debug())
```

loadCartridge 也接收 File 或 Uint8Array。ZIP 取首个非 __MACOSX 的 .nes，不支持加密。SHA-256 覆盖解压后的整份 iNES 文件。静态构建 pnpm build 不含本地路由，改用用户选择的 File 或 public/roms/manifest.json 中的 url。核心每 step 固定一帧，RGBA 256×240，单声道 44100 Hz Float32。倍速由调用者调度步数，不能跳过中间输入。

## 最小可执行回放

```json
{
  "version": 1,
  "romSha256": "d24b3cd86b785b3b9c10164d6299e26a33208ab6e4bb6d989acde38dc0ab6f36",
  "frames": 790,
  "inputs": [
    {"from":120,"to":120,"buttons":["Start"]},
    {"from":380,"to":380,"buttons":["Start"]},
    {"from":520,"to":790,"buttons":["Right"]},
    {"from":781,"to":781,"buttons":["B"]}
  ],
  "checkpoints":[{"frame":788,"event":"kill","score":100}]
}
```

- 所有帧从 1 起算，from 与 to 均包含，重复帧段就是 RLE。未声明帧为松开，重叠区间按位或。bit 0 到 7 依次为 A、B、Select、Start、Up、Down、Left、Right。主角 A 跳，B 攻击。Start 跳剧情、开始或暂停。
- 初始状态默认为冷启动。可将 core.save() 的对象写入 initialState，version 1、romSha256、inputs（从开机到快照的逐帧掩码）和 memory（核心二进制状态的 Base64）缺一不可。此时脚本帧相对存档起算，检查发生在每帧执行之后，kills 从脚本开始累计。
- @nesjs/core 2.7.0 原生直接回载在本地 775 帧实验中后续音频和状态哈希不一致。restore 用全新同版本核心按历史重建并逐字节校验 memory，耗时与起点帧数成正比。勿把频繁 seek 放在渲染热路径。仅导入可信快照。
- src/shared/replay.ts 导出 replaySchema 和 Replay。src/replay/index.ts 提供 record(sha, masks, initialState?) 和 parseReplay(json, sha)。CLI 以首个位置参数为文件，默认取本地 NG3，其他卡带用 --rom 相对路径。ROM 不符、越界、字段无效和断言失败均退出非零。
- checkpoints 只要求 frame。可选 phase、action、hp、score、x、y、worldX（镜头）、kills、event、hash 均按精确值校验。event 为当帧事件之一。无适配器时用 hash，等于 SHA-256(核心二进制状态 || RGBA)，含 CPU、RAM、PPU、OAM、APU 和映射器序列化数据，音频样本另做对比。
- --dump-frames 指定逗号分隔的帧，--probe 追加 RAM、OAM、扫描线、实体与图块 JSON。输出在 .verify/phase1，同号覆盖。不要提交本地快照和取证文件。

```powershell
pnpm typecheck
pnpm test
pnpm build
pnpm smoke
pnpm replay replays/ng3-act1-1-smoke.json --dump-frames '100,200,500,680,775,785,788,790,840,890,1050' --probe
pnpm replay replays/ng3-act1-1-smoke.json
pnpm replay replays/ng3-regression.json --dump-frames '300,400,900,930' --probe
pnpm replay replays/ng3-pipe.json --dump-frames '809,812,813,970' --probe
pnpm replay replays/ng3-wall.json --dump-frames '856,1055' --probe
```

编写新脚本时先去掉旧 hash，先定位阶段和位置，再调整区间，最后添加断言。四份脚本均为开发探测用，未经过独立验收官或网页回放验收。
 
## 阶段 2 · 无伤实战展示

```powershell
pnpm replay replays/ng3-act1-1-showcase.json
pnpm replay replays/ng3-act1-1-showcase.json
pnpm test
pnpm smoke
```

主脚本冷启动共 1200 帧、19 个检查点。F120 和 F380 按 Start，F520 起持续向右。F781 挥刀，F788 击杀首个 guard，F798 跳起，F814 抓管，F819 管上攻击，F827 同时破箱并拾取，F991 附墙，F1050 爬到 Y=112，F1102 已翻到舱顶，F1115 再跳，F1155 空中挥刀，F1200 落地继续向右。最终镜头 X=451、HP=16、得分 1100、击杀 1。最后一个 checkpoint 固定 SHA-256，修改输入后按实际复跑结果更新。

同一帧可写多条 checkpoint，F827 的 break 与 pickup 各校验一次。每个实验脚本的帧号只对自己的输入成立。CLI 参数 --dump-frames '785,788,814,827,991,1050,1102,1200' --probe 会覆盖 .verify/phase1 下的同号证据。此前四份脚本保留作回归。独立验收脚本与网页验证由验收线另行交付。

Mapper 3 从本地 temp/NES/games/Robo-Ninja Climb.nes 读取。见 [逐款许可核查](mapper3-audit.md)。
