---
name: stone-dev-flow
description: >-
  stone 开发流程（stone-dev-flow）：个人 AI 驱动软件与复杂项目开发全周期方法论，
  融合前松后紧双速开发、06 功能边界减法裁剪、风险螺旋优先级、四层模块解耦契约、
  CUJ 真实环境独立 QA 验收、半路/棕地项目接管与逃逸缺陷复盘。
  当用户提到“stone 开发流程”“按 stone 流程”“用我的开发流程”“启动新项目”
  “接管老项目/半路项目”“做 MVP 边界裁剪”“进入低对话自治开发”“做真实场景 CUJ 验收”
  或“逃逸缺陷复盘”时触发本技能。
---

# stone 开发流程（stone-dev-flow · v1.0.0）

本技能包将实战验证过的 **stone 开发流程**（「前松后紧双速开发 × 功能边界减法 × 风险螺旋 × 模块解耦 DAG × CUJ 真实端到端验收 × 逃逸缺陷闭环」）固化为跨 Agent 可执行剧本。完整理论依据与方法论溯源见 [THEORY.md](./THEORY.md)，安装与维护说明见 [README.md](./README.md)，浏览器可视化手册见 [index.html](./index.html)（后续每次更新本技能包时，须同步更新 `index.html` 与 `CHANGELOG.md`）。

## 核心权责边界（每次激活必守）

- **用户角色（PO / 决策与验收官）**：负责明确需求、拍板原型与 L3 关键决策、验收里程碑 Gate；**禁止让用户替 AI 肉测基础 Bug**。
- **Agent 角色（自治研发与 QA 团队）**：负责调研、解耦设计、逐模块编码、独立真实环境验收与自修 Bug；**未过真实环境 CUJ 验收禁止交付**。
- **四条实施铁律**：
  1. **根因优先**：修 Bug 必须给运行时证据与根因，禁止打表面补丁或静默 `return` / 静默兜底。
  2. **禁止放宽测试标准**：绝不通过删改有效断言或降低验收口径来凑绿灯。
  3. **证据驱动（U/D/R）**：规则必须标明依据（`U` 用户拍板 / `D` 既有决策 / `R` 外部一手调研），不凭印象瞎编。
  4. **极简去 AI 味**：单文件尽量 `<=600` 行，防功能堆叠与代码堆叠（AI Slop）；业务界面与汇报零开发术语、零废话。

---

## 场景路由（按当前需求只读对应参考文档，禁止一次全读）

### 场景 1 · 启动新项目（前半段：共创破冰 + 裁剪边界 + 静态原型）
- **何时走**：用户提出新想法或客户需求，需求与交互尚未冻结。
- **必读剧本**：[01-discovery-and-scope.md](./references/01-discovery-and-scope.md)
- **标准产出**：
  1. 网络 + GitHub 双腿调研与 1–2 个开源底座拆解（遵循竞品参照纪律）；
  2. 功能边界 5 步裁剪（核心任务一句话、最短闭环、减法检验、可逆性三分类、不做清单）；
  3. 可点击的静态 HTML 交互原型；
  4. 用户拍板后，用模板初始化仓库根目录文件：
     - [AGENTS.template.md](./resources/AGENTS.template.md) → `AGENTS.md`（及 1 行 `CLAUDE.md` 软指引）
     - [PROJECT_PROFILE.template.md](./resources/PROJECT_PROFILE.template.md) → `PROJECT_PROFILE.md`
     - [CONTRACTS.template.md](./resources/CONTRACTS.template.md) → `CONTRACTS.md`
     - [TASKS.template.md](./resources/TASKS.template.md) → `TASKS.md`

### 场景 2 · 原型已冻结，进入低对话自治研发（后半段）
- **何时走**：`PROJECT_PROFILE.md` 与原型已拍板，进入开发、集成与里程碑交付。
- **必读剧本**：[02-risk-spiral-and-dag.md](./references/02-risk-spiral-and-dag.md)
- **标准动作**：
  1. 按**风险螺旋模型**排序（永远先打穿风险最高/最容易死的核心链路，而非先堆简单页面）；
  2. 按四层解耦拆独立模块并写入 `CONTRACTS.md` 与 DAG 队列 `TASKS.md`；
  3. 逐模块独立实现 + 契约单测，每任务保持 Fresh Context 并及时提交 Git；
  4. 仅在 **L3 关键决策**（范围变更、核心交互范式、不可逆架构、外部成本/合规、连续 3 轮自修卡死）时暂停并给出「卡点 + 2–3 个带依据选项 + 推荐项」；L1/L2 细节自主推进。

### 场景 3 · 里程碑交付前独立 QA 验收 / 逃逸缺陷复盘
- **何时走**：里程碑开发完毕准备交用户验收，或用户/客户发现了任何漏网 Bug。
- **必读剧本**：[03-cuj-qa-and-defects.md](./references/03-cuj-qa-and-defects.md)
- **标准动作**：
  1. **角色分离**：用独立干净的子 Agent（或新上下文）执行验收，不轻信开发自测断言；
  2. **真实环境跑通 CUJ + 7 类破坏性场景**（无痕冷启动、零报错监听、异常乱点、F5 刷新持久化、真实文件、断网/错 Key、真实截图走查）；
  3. **逃逸缺陷双问**：先问为何现有测试没拦住 → 补稳定复现的红灯测试 → 再修根因验全绿。

### 场景 4 · 接管已开发一半的项目（棕地 Brownfield）
- **何时走**：面对已有代码、测试不全或历史耦合的老项目。
- **必读剧本**：[04-brownfield-takeover.md](./references/04-brownfield-takeover.md)
- **标准动作**：严禁推倒重写；执行「逆向测绘地图 → 先织现有核心 CUJ 回归保护网 → 局部绞杀式解耦 → 增量切入新流程」。
