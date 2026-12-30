# TASKS.md（跨 Agent 文件驱动总控队列 · Task Queue Supervisor）

> 状态图例：`[ ] 待执行` / `[~] 进行中` / `[x] 待评审` / `[R] 待独立QA` / `[✓] QA通过` / `[★] 老板已签字` / `[!] L3待拍板`  
> 核心原则：完全由文件 + 纯 CLI 门禁驱动，**不依赖特定平台的 session 间通信**，换任何 Agent（Antigravity / Claude Code / Codex / Cursor / WorkBuddy）都能 3 秒无缝接棒且不打折扣。

## 一、轻量角色分工与成本护栏（默认省算力防偷懒）
1. **日常开发（1 个功能块 = 1 个干净会话）**：按队列一次推进一个独立功能块（避免超长对话失忆，也严禁给每个小修小改都开 Worker + Reviewer）；只在允许的文件范围内修改 + 新增 1 个自生长断言 `scripts/checks/*.check.mjs`，跑通 `node scripts/verify.mjs` 并更新本表状态后收工。
2. **独立验收（仅在里程碑交差时起 1 个）**：不轻信开发自述，在真实环境按 `PROJECT_PROFILE.md` 核心旅程与破坏性场景实测。**核心链路若传 `skip / mock / dryRun` 跳过真实调用或必填产出为空，严禁判 `PASS`，必须标 `SKIPPED（阻断交付）`**。
3. **仅在多模块完全独立且确需并行时**，才允许按 `独占可写文件白名单` 并行派发多个 Worker；否则一律单会话顺序推进。
4. **极简交付**：日志/截图/哈希留在 `.stone/` 内部目录；给非技术负责人只交付「真实可点入口 + 10 行以内大白话说明 + 如实披露的未测项」，不塞满屏技术日志网页。

## 二、风险螺旋 DAG 任务队列（同一文件同一时刻仅允许一个写入者）

| ID | 里程碑 | 任务目标 | 依赖 | 独占可写文件白名单 | 状态 |
| :--- | :---: | :--- | :---: | :--- | :---: |
| **Q-00** | M0 | 外部/高风险硬边界技术探针 + 更新内部 `.stone/CONTRACTS.md`（不打扰非技术负责人签字） | 无 | `.stone/CONTRACTS.md`, `scripts/probes/*` | `[ ]` |
| **Q-01** | M1 | 模块 A 实现 + 自生长断言 `scripts/checks/01-*.check.mjs` | Q-00 | `src/module-a/*`, `scripts/checks/01-*.check.mjs` | `[ ]` |
| **Q-02** | M1 | 模块 B 实现 + 自生长断言 `scripts/checks/02-*.check.mjs` | Q-00 | `src/module-b/*`, `scripts/checks/02-*.check.mjs` | `[ ]` |
| **Q-03** | **M1 验收** | 独立 Verifier 真实环境黑盒实测 + 自动生成 10 秒裸审证据包 → **交用户签字** | Q-01, Q-02 | 仅写 `delivery/M1-*`（严禁改业务代码） | `[ ]` |

## 三、跨 Harness 标准化派发模板
- **Worker 派发**：`你是独立 Worker。仅阅读 AGENTS.md、SPEC/PROJECT_PROFILE、.stone/CONTRACTS.md 与任务 <Q-ID>。仅允许修改白名单文件：<白名单>；严禁改动既有测试断言与黄金真值表。完成后必须跑通 node scripts/verify.mjs 并汇报变更清单。`
- **Reviewer 派发**：`你是独立只读 Reviewer（严禁改代码）。运行 git diff --name-only 与 git diff，核查 <Q-ID> 是否越界、是否删改有效断言、单文件是否超限、是否违反 AGENTS.md。输出 APPROVE 或带行号的 REJECT。`
- **Verifier 派发（兼容无 Subagent 的新窗口/跨 Agent 接力）**：`请作为独立 QA 验收本里程碑：严禁修改任何业务代码；只读 SPEC/PROJECT_PROFILE，执行 node scripts/verify.mjs 并在真实环境黑盒跑通全部核心场景与破坏性场景，自动生成本项目声明的 10 秒裸审证据包（含原始输入/输出与真实运行凭证）后汇报问题清单。`

## 四、逃逸缺陷记录（Escaped Defects）
| 日期 | 缺陷现象 | 为何现有测试漏掉 | 新增红灯用例位置 | 根因修复提交 |
| :--- | :--- | :--- | :--- | :--- |
| — | — | — | — | — |
