# Changelog — stone 开发流程（`stone-dev-flow`）

## v2.2.0 (2026-12-30)
- **轻量会话与子 Agent 成本护栏**：取消“每个小任务必开 Worker + Reviewer”的重型派发；默认 **1 个功能块 = 1 个干净对话**（避免超长对话上下文退化，也避免动不动开十几个子 Agent 烧算力），仅在**里程碑交差前**起 **1 个独立 QA** 做真实环境验收。
- **禁跳步凑绿灯硬红线**：在 `rules/AGENTS.md` 与 `references/03-cuj-qa-and-defects.md` 固化禁令——核心链路测试若传 `skip / mock / dryRun` 跳过真实调用或必填输出为空，严禁判 `PASS`，只能标 `SKIPPED（阻断交付）`。
- **交付物极简与跨 Harness 收口**：技术日志/哈希/截图证据留在 `.stone/` 供机器与 QA 查验；面向非技术负责人只给「可直接打开的真实入口 + 简短大白话变更说明 + 如实披露的未测项」，默认不再生成技术日志报告网页。
- **跨平台队列与裸审空槽模板**：`resources/AGENTS.template.md`、`PROJECT_PROFILE.template.md`、`TASKS.template.md` 升级为平台无关的文件驱动骨架（纯 Node `verify.mjs` + Git `pre-commit`），保留项目定制槽不写死单一业务。

## v2.1.0 (2026-12-30)
- **单一事实源（SSOT）自动构建 HTML**：新增 `scripts/build-html.mjs` 与自身门禁 `scripts/verify.mjs`，`index.html` 改为直接从 `plugin.json` 与源 Markdown 自动生成并强校验同步，彻底消灭双源手写漏同步（并沉淀为回归库 `D-09`）。
- **文档职责硬切分**：`rules/AGENTS.md`（≤20 行常驻红线）、`SKILL.md`（场景路由与剧本）、`README.md`（安装与维护）各自归位，消除重复抄写。
- **轻量化版本纪律（修正 `D-08`）**：日常小改只用 Git commit 留痕，仅在里程碑/发版交付时递增版本号并更新 `CHANGELOG.md`，并由 `verify.mjs` 自动校验一致性。
- **自生长业务门禁机制**：`resources/verify.template.mjs` 新增 `scripts/checks/*.check.mjs` 自动发现执行机制，并在常驻铁律中规定“每完成 1 个核心功能或修好 1 个真 Bug，自动追加 1 个 `.check.mjs` 真实断言”，让 `Stop` Hook 随项目演进自动变厚。

## v2.0.0 (2026-12-29)
- **架构升级：从“纯 Skill 文档”升级为“三层物理闭环工程套件（Antigravity 插件 + 跨 Agent 套件）”**：
  - **第 1 层（常驻反射神经）**：新增 `rules/AGENTS.md`（≤20 行 `always_on` 极简铁律），每轮强注入核心红线与场景路由，不再依赖用户口头提醒或 AI 记性；
  - **第 2 层（按需操作手册）**：保留 `SKILL.md` + `references/01–05` + `resources/` 渐进式加载，零 Token 浪费；
  - **第 3 层（物理裁判门禁）**：新增 `plugin.json`、`hooks.json` 与 `hooks/stop-gate.mjs`（基于 Antigravity 原生 **`Stop` Hook**，而非每步误触发的 `PostInvocation`），在 AI 准备停下来交付的瞬间自动拦截：
    - 纯问答/无代码变更毫秒级放行；
    - 优先运行项目中立脚本 `scripts/verify.mjs`（或 `npm run verify`），无脚本时自动兜底检查改动文件的 JS 语法、JSON 合法性与多余副本垃圾文件；
    - 内置防死循环安全阀（单轮最多强行打回 `2` 次，防止烧光算力）。
- **多项目 & 跨 Agent 一键接入**：新增 `resources/verify.template.mjs` 与 `scripts/init-project.mjs`（支持 `--mode brownfield|new`，安全不覆盖已有文件），并升级 `sync-local.ps1` 同时同步 Antigravity 全局插件目录与 `~/.agents/skills/`。

## v1.1.1 (2026-12-29)
- 在 `references/05-defect-regression-bank.md` 追加 **`D-07`（禁止另起平行测试页割裂原主页面体验）** 与 **`D-08`（每次交付必须自动递增版本号并同步更新 `CHANGELOG.md`）**。

## v1.1.0 (2026-12-29)
- **反假智能与原始输出裸审（铁律 5）**：在 `SKILL.md` 新增第 5 条实施铁律，明令禁止用静态 `if/else` 死模板冒充真语义智能；里程碑交付必须裸露 6–10 组对抗样本的原始输入与完整原始输出，禁止只报汇总全绿数字。
- **第 8 类破坏性场景（业务常识对抗盲测）**：在 `references/03-cuj-qa-and-defects.md` 将 7 类技术级破坏性场景升级为 **8 类**，新增第 8 类 `Anti-Happy-Path` 跨维度业务常识对抗抽测，专门拦截残留词、大类默认值张冠李戴与场景前后分裂。
- **跨项目高频逃逸缺陷回归库**：新增 `references/05-defect-regression-bank.md`，沉淀 `D-01 ~ D-06` 六条跨项目通用缺陷模式；每次同类任务 QA 门禁前必逐条过检，逃逸缺陷闭环升级为三步（追责补测 → 根治 → 跨项目沉淀）。

## v1.0.0 (2026-12-27)
- 首个正式开源与个人长期维护版本发布（仓库：`https://github.com/stone4487/stone-dev-flow`）。
- 完整内置：
  - `SKILL.md`：主入口与 4 大场景按需路由 + 4 条实施铁律；
  - `README.md`：全平台安装、场景使用与本地/GitHub 维护指南；
  - `THEORY.md`：完整理论依据与四大方法论支柱溯源（06 边界原则 + 风险螺旋/CUJ/DAG/逃逸缺陷 + 土豆姐 `pstack` & Harness Engineering + 真实项目实战复盘）；
  - `references/01–04`：前半段共创、后半段自治、独立 QA 与逃逸缺陷、棕地老项目 4 套按需加载剧本；
  - `resources/*.template.md`：跨 Agent 项目初始化 4 件套模板（`AGENTS.md` / `PROJECT_PROFILE.md` / `CONTRACTS.md` / `TASKS.md`）；
  - `sync-local.ps1`：Windows 本机一键同步至全局 `~/.agents/skills/stone-dev-flow` 脚本。
