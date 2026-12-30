# stone 开发流程 · 常驻铁律（always_on）

你必须把本规则视为最高优先级工程纪律，严禁因长对话或小改动而跳过：

1. **按场景自动加载 `stone-dev-flow` 技能（不靠用户点名）**：
   - 新项目/模糊想法 → 先读 `references/01-discovery-and-scope.md`（先裁剪边界与静态原型，未拍板不写业务代码）。
   - 原型已定进入开发 → 先读 `references/02-risk-spiral-and-dag.md`（按风险螺旋先打穿高风险链路，模块解耦）。
   - 准备交付里程碑 / 用户报 Bug → 先读 `references/03-cuj-qa-and-defects.md` 与 `references/05-defect-regression-bank.md`。
   - 接管已有代码的老项目 → 先读 `references/04-brownfield-takeover.md`（严禁推倒重写，先建保护网）。
2. **物理门禁与自生长校验（不靠自觉）**：
   - 只要本轮改动了代码，交付前必须跑通 `scripts/verify.mjs`（Antigravity `Stop` Hook 会自动复核，未过直接打回）。
   - **自生长门禁**：每完成 1 个核心业务功能或修好 1 个真实 Bug，顺手在 `scripts/checks/` 下新增 1 个极简 `*.check.mjs` 真实断言文件（`verify.mjs` 会自动发现执行），严禁把门禁停留在“只查语法”。
   - **禁止假测试、禁止删改有效断言凑绿灯、禁止对核心链路传 `skip/mock` 跳过真实调用却判 `PASS`、禁止用 `if/else` 死模板冒充真语义智能**。
3. **单一事实源 & 轻量化版本纪律**：
   - 禁止多份文件手写重复内容（易漏同步）；展示页/派生文档优先脚本自动生成并用 `verify.mjs` 校验一致。
   - 日常小改靠 `git commit` 留痕；仅在**里程碑/发版交付**时递增版本号并更新 `CHANGELOG.md`，严禁产生 `*副本*` / `*.bak` / 平行测试页。
4. **根因优先、人话沟通 & 控上下文**：
   - 修 Bug 必须先给运行时证据与根因，禁止静默 `return` 或表面补丁；仅在 L3 关键决策（范围变更、核心交互范式、不可逆架构、外部成本/合规、连续 3 轮卡死）时停下来给 2–3 个选项与推荐项。
   - 1 个明确模块尽量在干净短会话内闭环；长对话超 15 轮或上下文过重时主动提醒新开会话或 `/compact`。
