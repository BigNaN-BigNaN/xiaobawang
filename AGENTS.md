# AGENTS.md — 小霸王（FC/NES 2.5D PBR 重制工坊）

本仓库为纯前端 FC/NES 2.5D PBR 同屏重制工程：由单一确定性模拟核心驱动原版卡带与 C2 暗黑赛博剪影 2.5D PBR 画面，支持录制回放、AI 输入脚本测试与双形态可玩交付。

## 最高优先级安全红线
- **锁屏与桌面安全**：无论屏幕状态如何，严禁尝试/请求/触发解锁、唤醒屏幕、使用 Computer Use、模拟系统键鼠、截取桌面、接管用户已打开浏览器或启动 `Mesen.exe` 等交互窗口；所有浏览器自动化仅限独立 Playwright 无头模式（`headless: true`）。遇到锁屏或解锁提示立即停止相关操作，不重试。
- **版权与仓库边界**：严禁将商业 `.nes`/`.zip` ROM、本地快照或 `.verify/` 提交进 Git 或打进静态/便携产物；严禁 `git push` 或对外发布。

## 常用命令
- `pnpm typecheck` — TypeScript 类型检查
- `pnpm test` — 运行 `src/` 单元测试
- `pnpm build:assets` — 离线无 Blender 导出 `.glb` 资产至 `public/assets/models/`
- `pnpm replay <replay.json>` — 无头运行 AI 输入脚本并校验状态与哈希
- `pnpm smoke` — 多 Mapper 开源卡带冒烟验证
- `pnpm build` — 静态站点构建（`dist/`）
- `pnpm build:portable` — 离线单文件便携 HTML 构建（`dist-portable/xiaobawang.html`）
- `pnpm dev` — 本地开发服务（`start-web.bat` 仅人工双击使用，未核实无交互弹窗前不得纳入自动化）

## 权威规则与文档索引（唯一事实源，不在他处重复抄写）
- 安全、版权与提交流程：`.ns/assets/rules/rule-repo-and-safety.md`
- 工程契约、性能口径、便携构建与 Karpathy 编码纪律：`.ns/assets/rules/rule-architecture-and-engineering.md`
- C2 美术原则、初始渲染参数与失败条件：`.ns/assets/rules/rule-c2-art-direction.md`
- 岗位目录所有权、接口冻结与交付责任：`.ns/assets/rules/rule-directory-ownership.md`
- 视觉参考设定包（5 图）：`temp/concepts/c2-pack/`（`C2-01` 隼龙三视图、`C2-02` Act 1-1 多层跑酷、`C2-03` Act 1-2 螳螂 Boss、`C2-04` Act 2-2 裂隙熔岩、`C2-05` Act 2-3 月夜水坝夜潜兽；Act 3 暗林基地大黄金虫沿用同一 C2 工艺并严守章节差异矩阵）
- 20 项二值验收红宝书：`.ns/assets/prompts/xbw-c2-acceptance-rubric.md`（`ACC-01`~`ACC-20`）
- 演进基线与总账本：`docs/c2-render-baseline.md`、`docs/ng3-complete-ledger.md`
