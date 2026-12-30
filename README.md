# stone 开发流程（`stone-dev-flow`）

> **三层物理闭环 AI 研发工程套件（Antigravity 完整插件 + `agentskills.io` 跨 Agent 通用技能包）**  
> 适用工具：**Google Antigravity** · **Cursor** · **Codex** · **Claude Code** · **Gemini CLI**

**仓库地址**：`https://github.com/stone4487/stone-dev-flow`  
**核心架构（v2.0.0 三层闭环，不靠 AI 自觉）**：
1. **第 1 层 · 常驻反射神经（`rules/AGENTS.md`）**：≤20 行 `always_on` 极简铁律，每轮强制注入，不靠用户口头提醒或 AI 记性；
2. **第 2 层 · 按需操作手册（`SKILL.md` + `references/01–05`）**：渐进式加载，零 Token 浪费；
3. **第 3 层 · 物理裁判门禁（`hooks/stop-gate.mjs` + `scripts/verify.mjs`）**：基于 Antigravity 原生 **`Stop` Hook**，AI 准备停下来交付半成品时自动跑验证脚本与基线检查，未过直接打回重修（内置最多 2 次防死循环安全阀，纯问答毫秒放行）。

---

## 一、快速安装（1 分钟上手）

### 方式 1：Antigravity 一键安装完整三层插件（Rule + Skill + Stop 门禁）

```powershell
# Windows (PowerShell)
git clone https://github.com/stone4487/stone-dev-flow.git "$env:USERPROFILE\.gemini\config\plugins\stone-dev-flow"
# 或克隆到任意本地目录后执行 .\sync-local.ps1（会同时同步 Antigravity 插件与 ~/.agents/skills/）
```

### 方式 2：其他 Agent（Cursor / Codex / Claude Code / Gemini CLI）安装 Skill + 中立门禁

**Cursor / Codex / Gemini CLI（全局生效）：**
```bash
# macOS / Linux
git clone https://github.com/stone4487/stone-dev-flow.git ~/.agents/skills/stone-dev-flow
```
```powershell
# Windows (PowerShell)
git clone https://github.com/stone4487/stone-dev-flow.git "$env:USERPROFILE\.agents\skills\stone-dev-flow"
```

**Claude Code（全局生效）：**
```bash
# macOS / Linux
git clone https://github.com/stone4487/stone-dev-flow.git ~/.claude/skills/stone-dev-flow
```
```powershell
# Windows (PowerShell)
git clone https://github.com/stone4487/stone-dev-flow.git "$env:USERPROFILE\.claude\skills\stone-dev-flow"
```

### 为现有老项目 / 全新项目一键接入中立门禁（跨所有 Agent 生效）
```powershell
# 现有老项目（不覆盖已有文件，仅补齐 AGENTS.md + CLAUDE.md + scripts/verify.mjs）
node "H:\AI工具\stone-dev-flow\scripts\init-project.mjs" "你的项目目录" --mode brownfield

# 全新项目（额外补齐 PROJECT_PROFILE.md + CONTRACTS.md + TASKS.md）
node "H:\AI工具\stone-dev-flow\scripts\init-project.mjs" "你的新项目目录" --mode new
```

---

## 二、这个 Skill 怎么使用？

安装后无需记忆复杂指令，**新开会话**后用自然语言触发即可（在关键节点顺口带一句「**按 stone 开发流程**」可确保 100% 精准激活）：

| 使用场景 | 你直接这样对 AI 说 | AI 会自动加载的剧本与动作 |
| :--- | :--- | :--- |
| **1. 启动全新项目（前半段共创）** | 「按 **stone 开发流程** 启动新项目：我要做【一句话目标】，客户是【谁】」 | 加载 `01-discovery-and-scope.md` → 网络 + GitHub 双腿调研 → 5 步功能边界减法裁剪 → 输出可点击静态 HTML 交互原型供你拍板 |
| **2. 原型定稿，切低对话自治开发** | 「原型已拍板，按 **stone 开发流程** 初始化项目文件并进入后半段自治开发」 | 从 `resources/` 生成 `AGENTS.md`、`PROJECT_PROFILE.md`、`CONTRACTS.md`、`TASKS.md` → 加载 `02-risk-spiral-and-dag.md` → 按风险螺旋与 DAG 队列逐模块推进 |
| **3. 里程碑交付前独立 QA 验收** | 「按 **stone 开发流程** 跑一次独立 QA 真实场景 CUJ 验收」 | 加载 `03-cuj-qa-and-defects.md` → 角色分离 → 在真实环境跑通全部 CUJ + 7 类破坏性场景 + 真实截图走查 → 自修至 0 阻断 Bug 后交付验收包 |
| **4. 发现漏网 Bug（逃逸缺陷）** | 「我测出一个问题：【现象】，按 **stone 开发流程** 走逃逸缺陷复盘」 | 强制先问“为何现有测试体系没拦住它”→ 先补稳定复现的红灯用例 → 再查根因修复验全绿 |
| **5. 接管已开发一半的老项目 / 换 Agent 接棒** | 「按 **stone 开发流程** 接管这个项目，本轮目标是【…】」 | 先读项目 `AGENTS.md` + `TASKS.md` + 跑 `verify.mjs` 摸清现状，严禁推倒重写，先织保护网再增量推进 |
| **6. 项目收口 / 沉淀个人习惯** | 「复盘一下这个项目，提炼 1–2 条最痛的经验写进 **stone 开发流程**」 | 只保留 1–2 条最高价值教训（防规则臃肿），自动更新回归库、重编 `index.html` 并推送 GitHub |

> **跨项目零操心提示**：新项目初始化完成后，根目录会生成 `AGENTS.md`（≤60 行）。以后在该项目里开任何新会话（或换 Cursor / Claude Code / Codex 接手），AI 都会自动读取 `AGENTS.md`，无需每次重提技能名。

---

## 三、目录结构（渐进式按需加载，极低 Token 开销）

```text
stone-dev-flow/
├── SKILL.md                             # 技能主入口（触发路由 + 4 条实施铁律，按需加载）
├── index.html                           # 单文件可视化手册（双击浏览器直开，每次更新须同步维护）
├── README.md                            # 使用说明与维护手册（本文件）
├── THEORY.md                            # 理论依据、业界方法论对比与实战复盘溯源
├── CHANGELOG.md                         # 版本演进记录
├── LICENSE                              # MIT 开源协议
├── sync-local.ps1                       # Windows 本机一键同步到全局 ~/.agents/skills 脚本
├── references/                          # 按场景分拆的 4 套执行剧本（只读当前需要的那 1 份）
│   ├── 01-discovery-and-scope.md        #   双腿调研 + 06 功能边界 5 步减法 + 静态原型
│   ├── 02-risk-spiral-and-dag.md        #   风险螺旋 + 四层解耦契约 + DAG 队列 + Fresh Context
│   ├── 03-cuj-qa-and-defects.md         #   独立 QA 真实 CUJ + 7 类破坏性场景 + 逃逸缺陷双问
│   └── 04-brownfield-takeover.md        #   棕地/半路项目 4 步安全接管
└── resources/                           # 跨 Agent 项目初始化模板
    ├── AGENTS.template.md               #   根目录跨工具宪法模板（≤60 行）
    ├── PROJECT_PROFILE.template.md      #   1 页项目宪法模板（含 CUJ / 边界 / 风险排序）
    ├── CONTRACTS.template.md            #   模块接口契约模板
    └── TASKS.template.md                #   DAG 风险螺旋任务队列模板
```

---

## 四、理论依据速览

本技能包不是凭空杜撰的提示词，而是融合了 4 套经过实战验证的体系（完整论述与依据来源见 **[THEORY.md](./THEORY.md)**）：
1. **产品边界减法哲学**：融合《06-功能边界判断原则》（核心任务一句话、最短闭环、YAGNI + 证据驱动、可逆性三分类、减法检验、不做清单、竞品参照纪律、上线 `<5%` 使用率下线红线），并升级适配复杂模块化系统；
2. **风险螺旋 & 多角色编排**：吸收《风险螺旋模型 & Orchestrated Task & Supervisor》（`Project Profile`、风险最高优先打穿、`Orchestrator / Architect / Programmer / Reviewer / Independent Reviewer`、`CUJ First` 测试体系、DAG 任务拓扑、`Escaped Defects` 逃逸缺陷双问）；
3. **2025–2026 顶级 AI 工程范式**：吸收 Lauren Tan (`@poteto`) `pstack`（把纪律编译成可执行 Skill、`/why` 查根因、`/tdd`、`/unslop` 去 AI 味）、Harness Engineering（`Agent = Model + Harness`）、Andrej Karpathy *Agentic Engineering*、Boris Cherny 极简护栏、Geoffrey Huntley *Ralph Fresh-Context Loop* 及 `AGENTS.md` 开放标准；
4. **真实复杂项目实战教训**：沉淀自多版本复杂 AI 产品真实研发复盘，针对性根治「假 DOM 测试全绿却人工截 301 张图抓 Bug」「巨石单文件与 500K 长会话上下文腐烂」「传统 8 阶段瀑布效率塌陷」等顽疾。

---

## 五、作者维护指南（本地开发 ↔ 全局生效 ↔ GitHub 推送）

### 关键路径与地址备忘
- **本地源仓库（主维护目录）**：`H:\AI工具\stone-dev-flow`
- **本机全局生效目录**：`C:\Users\AAA\.agents\skills\stone-dev-flow`
- **GitHub 远程仓库**：`https://github.com/stone4487/stone-dev-flow`
- **Git 推送地址（HTTPS）**：`https://github.com/stone4487/stone-dev-flow.git`

### 日常更新与发布 3 步走
以后你在 `H:\AI工具\stone-dev-flow` 改完任何剧本、模板或新增经验后，**请同步更新 `index.html`（可视化手册）与 `CHANGELOG.md`**：

```powershell
cd "H:\AI工具\stone-dev-flow"

# 1. 一键同步到本机全局技能目录（新会话立刻生效）
.\sync-local.ps1

# 2. 更新 CHANGELOG.md 版本号后提交并推送到 GitHub
git add -A
git commit -m "chore: 更新 xxx 规则 (v1.x.x)"
git push origin main

# 3. 重大版本可顺手打 Tag（方便他人按版本锁定）
git tag v1.0.0
git push origin v1.0.0
```
