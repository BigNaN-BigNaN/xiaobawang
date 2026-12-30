# 小霸王 FC 阶段 1 · 核心交接

环境为 Node 26.3.0、pnpm 11.28.5。仓库内执行方式见 [输入与回放](input-format.md)，地址、截图帧及置信范围见 [1-1A 测绘](ng3-act1-1-mapping.md)。本轮没有推送或发布。

## 验证

- pnpm typecheck、pnpm build、pnpm test 通过。Vitest 在 src 内发现两项测试。初次未限制目录时误收集了 temp 下其他模拟器的 31 组测试，现已限定项目源码范围。
- @nesjs/core 2.7.0 按帧运行，MMC3 分屏观测通过。存档 F775 恢复后 F776–805 逐帧 RGBA、RAM、PCM 字节一致，F1050 最终哈希一致。恢复依赖输入重建，长回放定位会有延迟。
- 主脚本连续执行两次。下列两行来自 run1.txt、run2.txt。F788 击杀、F840 跳跃、F890 暂停、F930 继续，最终镜头 X=264、HP=16、得分 100。

```
PASS 12 samples 770493 peak 0.7842990756034851 SHA256 b3c7a7a69beee5e1fa048bef88c74e8c252f1fb543b8818ed4186b32df56f5d2
PASS 12 samples 770493 peak 0.7842990756034851 SHA256 b3c7a7a69beee5e1fa048bef88c74e8c252f1fb543b8818ed4186b32df56f5d2
```

- .verify/phase1 下的原始帧包括 regression 的 300.png 剧情、400.png 标题、900.png 蹲伏，主脚本的 500.png 章节卡、680.png 开局、775.png 卷轴、785.png 挥刀、790.png 击杀、840.png 跳跃，以及 pipe 的 809.png 飞行物与 wall 的 1055.png 附墙。每张均为 256×240 核心输出。
- GET /__local-rom/ng3 实测 SHA 与目标一致，POST 404。dist 仅有以下四份内置卡带，无本地中间件地址。git-status.txt 为未提交文件清单，临时目录均被忽略。

## Homebrew

pnpm smoke 每款跑 420 帧，每 30 帧抽样保存颜色数最多的帧，已人工复核启动 PNG。manifest.json 有各自 SHA、作者和来源。本地作品清单配合上游声明核查，未对二进制做源码重构比对。

|卡带|Mapper|取证帧|来源与使用条件|
|---|---|---|---|
|Thwaite|0|30|[GPL 3+](https://github.com/pinobatch/thwaite-nes)|
|Driar|1|30|[署名、非商业 3.0](https://driar.se/)|
|240pee|2|30|[GPL 2+](https://github.com/pinobatch/240p-test-mini)|
|Robo-Ninja Climb|3|30|[作者可免费下载页](https://gauauu.itch.io/robo-ninja-climb)，仅本地读取|
|Annalog|4|300|[GPL 3+](https://github.com/mdsteele/annalog)|

仅作本地开发，未准备外部分发所需的对应源码包。Driar 有非商业限制。未从外部下载任何卡带。

## 待验收范围

src/shared/index.ts 和 replay.ts 可供下游接入。实体 HP、部分动作、危险地形和掉落物语义仍有待测项。这里没有实现 UI、PBR、资产脚本，未运行网页看他玩或独立验收。四份脚本都由本轮开发编写。
