# Mapper 3 本地候选核查

2026-12-30。只读扫描 temp/NES/games 下的 iNES，按 (header[6] >> 4) | (header[7] & 240) 得到 10 份 CNROM 文件。下列指纹为本地 SHA-256 前 12 位。没有找到能明确覆盖这些具体 ROM 及所含美术、音频的本项目随仓分发许可。此结论只描述本次可核实的证据，不能据此断定作者禁止一切分发。

|本地文件（省略 .nes）|指纹|核查依据|
|---|---|---|
|Alfonzo Melee!|36b5c1c031e9|[作者的发布说明](https://www.spoonybard.ca/2018/01/the-alfonzo-game-and-alfonzo-melee.html)，未确认第三方打包许可。|
|Espitene|b16795513914|[作者下载页](https://mojontwins.itch.io/espitene-nes)，未确认本地二进制再发行条款。|
|Espitenen und Herr Pimponen|77048873b2c7|[作品资料](https://www.mobygames.com/game/134392/espitenen-und-herr-pimponen/)，未找到对应版本授权。|
|guild_quest|ac31292c6436|[同名候选](https://johnybot.itch.io/guild-quest)，未能核实与本地版本的对应关系及分发授权。|
|miedow|6fe404744ba7|[开发帖](https://forums.nesdev.org/viewtopic.php?t=16889) 与 [Retrobrews](https://github.com/retrobrews/nes-games)，后者明确限其项目。|
|MULTIDEFENDER|b692fe10aeab|[作者源码](https://github.com/tvoybro/Multidefender2020)，README 和常见根许可文件未见可用的整包分发授权。|
|Project Blue|6c2a560fe1be|[发行页](https://toggleswitch.itch.io/projectblue)，未确认本地小容量版本授权。|
|Robo-Ninja Climb|3f3df4748a0a|[作者站点](https://www.bitethechili.com/roboninja-climb/) 链接的 [NES 源码 README](https://bitbucket.org/gauauu/robo-ninja-climb/src/master/README.md) 说明许可尚待公布，其他使用需联系作者。第三方清单的 CC 声明所引许可证链接返回 404，无法确认适用。|
|Solar Wars|447503b850a8|[NESdev 资料](https://www.nesdev.org/wiki/Projects) 标为 freeware，未确认可随本工程打包。|
|yun|fb0026dd31b0|[源码与编译说明](https://github.com/mojontwins/yun)，未核实整包许可。[Retrobrews](https://github.com/retrobrews/nes-games) 许可限定其项目。|

[Mojon Twins 引擎说明](https://github.com/mojontwins/MK1_NES) 对引擎、示例和资产分别说明，未直接用于推定上述具体 ROM 的授权。未下载外部 ROM，未联系作者。保留原四款内置清单和白名单。pnpm smoke 及 pnpm test 均额外在本地读取 Robo-Ninja Climb，覆盖 Mapper 3。
