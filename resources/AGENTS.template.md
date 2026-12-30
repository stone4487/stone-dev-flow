# AGENTS.md

> 本文件为跨 Agent 统一入口（Antigravity / Cursor / Codex / Gemini CLI 原生读取；根目录同步放 1 行 `CLAUDE.md` / `GEMINI.md` / `.cursor/rules/stone.mdc` 指针指向本文件）。保持精简 ≤60 行。

## 必读上下文（按需读取，禁止盲扫全库）
- 唯一产品人话真源：`PROJECT_PROFILE.md`（或 `SPEC.md`）
- 文件驱动任务总控队列：`TASKS.md`
- 内部工程黑盒（不打扰非技术负责人）：`.stone/CONTRACTS.md`、`.stone/REPO_MAP.md`、`.stone/last-verify.json`

## 唯一跨平台物理裁判（所有 Agent 提交与交付前必绿）
- 一键门禁：`node scripts/verify.mjs`（同时挂接 Git 原生 `.git/hooks/pre-commit`，不依赖特定平台私有 Hook）
- 构建 / 语法检查：`<填写实际命令，如 npm run build>`
- 真实环境 CUJ 验收：`<填写实际命令，如 npm run test:e2e>`

## 不可违背的实施铁律
1. **根因优先**：修 Bug 必须给运行时证据与根因，禁止打表面补丁、静默 `return` 或未经同意的静默兜底。
2. **禁止放宽测试与篡改真值表**：绝不删改有效断言或黄金真值基准来凑绿灯。
3. **四角色隔离与真实证据**：写代码的 Agent 不签字；里程碑交付必须由独立 QA 脚本自动产出 10 秒裸审证据包，严禁手写“测试全绿”糊弄。
4. **逃逸缺陷双问**：人工/客户测出 Bug 时，先补一条可稳定复现的红灯测试，再修根因验全绿。
5. **模块化与非技术友好**：单文件尽量 `<=600` 行；业务界面、验收报告与用户回复零工程黑话、零废话。
6. **决策升级**：L1 实现细节自决；涉及范围、核心交互、不可逆架构、外部成本或连续 3 轮卡死时暂停，给出「卡点 + 2–3 个带依据选项 + 推荐项」。
