---
layout: post
title: "土豆姐（Lauren Tan / @poteto）AI 编程思想体系深度整理"
title_in_body: true
---
# 土豆姐（Lauren Tan / `@poteto`）AI 编程思想体系深度整理

> **资料来源**：基于 Lauren Tan（`@poteto`，SpaceXSI / Grok `@bot` Principal Engineer，前 Cursor Agent Window 负责人、前 React 核心团队成员，`pstack` 作者）在 X 上的 **8 篇核心长文（X Articles）** 与 **230+ 条原创推文**系统提炼。
> **整理日期**：2026-12-21

---

## 一、核心思想演进脉络（2026.01 – 2026.12）

土豆姐并非空谈理论的观察者，而是常年在超大规模实战一线（单月合并 2,000–2,500 个生产 PR、28 人用 69 天重写 Cursor 性能提升 3–10 倍、4 天落地 1,150 个 PR 做出 2.5D 游戏 `tibo.dog`）不断迭代并推翻自己旧认知的工程师。她在 2026 年一整年的思想演进脉络非常清晰：

**上半程（2026.01 – 2026.06）**

```mermaid
flowchart LR
    A["2026.01<br/>Deepcoding &<br/>编码已死，工程永生"] --> B["2026.05<br/>How I Use Cursor<br/>先做深再做宽 · pstack"]
    B --> C["2026.06<br/>Loops You Can Trust<br/>验证是核心瓶颈 · 打造杠杆"]
```

**下半程（2026.09 – 2026.12）**

```mermaid
flowchart LR
    D["2026.09<br/>pstack 完全指南 1&2<br/>代码即规划 · 监督更聪明的人"] --> E["2026.10-11<br/>倒金字塔 & 形式化验证<br/>TLA+ · Statechart · 反快速补丁"]
    E --> F["2026.12<br/>去散文化 & 重写一切<br/>删减 Markdown · 编程语言即 Harness"]
```

---

## 二、工程师的新定位：编码已死，工程永生

### 1. 从“手写代码”到“建造造机器的机器”
- **核心判断**：手写语法的时代已经结束（*"Coding is dead"*），但软件工程比以往任何时候都更重要（*"Long live Engineering"*）。
- **《异星工厂》（Factorio）隐喻**：过去工程师是拿着十字镐挖矿的手艺人；AI 时代我们不再亲自挖矿，而是建造自动化流水线、无人机和工厂——不断重构、扩展、排查瓶颈，让“造机器的机器”稳定运转。
- **在 2026 年用不好 AI，本质上是技能与心智模型问题**：瓶颈已不再是模型能力，而是人类能否构建出让 Agent 发挥威力的 **Harness（工程脚手架与约束环境）**。

### 2. “园丁（Gardener）”与“有机架构（Organic Architecture）”
- **代码不再是一滴一滴流入，而是像奔涌的河流**：大厂过去就面临“人类 Slop（低质代码）”问题，靠的是强约束、Lint、编译器和可观测性；AI 只是把大厂的规模化工程难题带给了每一个人和每一个小团队。
- **每个团队都需要一个“园丁”**：在每天数百个 PR 涌入仓库时，持续观察代码坏味道（如重复的 helper、蔓延的 lint 忽略注释），不停修剪杂草、加固地基，让所有工程师甚至 PM、设计师都能在安全护栏内高质贡献代码。
- **反对“Software Factory（软件工厂）”的空洞营销词**：她直言中心化的“软件工厂”就像计划经济，已经沦为没有实质含义的营销词汇；真正有效的是**押注个体卓越 + 用你自己的代码亲手打造确定性的工程护栏**。

---

## 三、核心基石：信任倒金字塔与七层确定性工程体系

> **核心信条**：*"Make the easy thing the right thing."*（让正确的做法成为 Agent 最容易走的路径。）
> **核心动作**：*"Whenever you find yourself correcting your agent, tell it to 'shift left'."*（每当你发现自己在纠正 Agent，就让它“左移”——把这次教训固化成更前置的确定性检查。）

### 1. 信任倒金字塔（Inverse Pyramid of Trust）

要把精力从底部的“人工兜底”全面上移到顶部的“代码确定性”：

| 层级（投入精力由高到低） | 手段 | 特点与杠杆 |
| :--- | :--- | :--- |
| **第 1 层：代码库本身（最高杠杆）** | 更好的架构、更强的类型系统与不变量、清晰的模块边界、删除死代码 | **100% 确定性、最省 Token**；从根源上消灭一类错误，以后再也不用操心 |
| **第 2 层：静态分析与自动验证** | 自定义 Lint 规则、类型检查、CI 门禁、自动化测试、形式化验证（TLA+） | 在代码运行或人工介入前低成本拦截问题 |
| **第 3 层：非结构化散文（极力压缩）** | `AGENTS.md`、Rules、Skills、代码注释 | **仅用于工具无法强制、必须依赖 Agent 判断的极小部分**，且必须经过 Eval 证明有效 |
| **第 4 层：人工 Code Review（最低杠杆）** | 逐行审查 PR | 最难扩展；在 Agent 高速产出的时代，人工精力应花在设计环境而非逐行挑错 |

### 2. 确定性工程七层技术栈（摘自 AIE 演讲《All Code Is Slop (Except Mine)》）

土豆姐在 2026 年 12 月将其一整套不依赖特定厂商、纯靠自有代码治理 Agent 的工程手段总结为 **7 层技术栈**：

1. **Codebase Shape（代码库形态）**：强类型系统（让非法状态不可表示 *Make illegal states unrepresentable*）、细化类型（Refinement Types）、深模块（Deep Modules）、用 AST Codemod 做全局重构而非查找替换、**坚决删除死代码与旧 API**（防止 Agent 抄错范例）。
2. **Static Analysis（静态分析）**：类型检查、自定义 Lint 规则、格式化工具、架构与 Import 边界检查、无用导出检测。
3. **Testing（多维测试）**：**多写集成测试与 E2E 测试，少写脆弱的单元测试**；高频使用 Snapshot / Expect Tests（类似 React Compiler 的 Fixture 测试，极大缩小人类评审面）、Property-based Testing（属性测试）、Fuzzing、差分测试（Differential Testing）、契约测试、变异测试（Mutation Testing，检验测试本身是否真能抓到 Bug）。
4. **Formal Methods（形式化方法）**：TLA+ 模型检测（配合 Statechart 状态图可视化业务流）、Lean / Coq 定理证明、Z3 SMT 求解器、契约式设计。
5. **Runtime（运行时保障）**：运行时断言与不变量、确定性仿真测试（DST，如 FoundationDB / Antithesis 模式）、录制与回放、可观测性与 Tracing、Feature Flags 与金丝雀发布。
6. **Feedback Loop（反馈闭环）**：CI 门禁、密封可复现构建（Hermetic Builds）、沙盒环境、极速测试循环与 Eval。
7. **Agent Judgment（Agent 自主判断）**：Rules、Skills、Prompts 与审查，**只留给前 6 层工具都无法判定的问题**。

### 3. 反常识的工程铁律
- **非结构化文本是负债（Delete Unstructured Text）**：越来越多的 `AGENTS.md`、Cursor Rules、冗长 Markdown 规范不仅消耗上下文，盲测 Eval 往往证明它们反而会**降低模型表现**。能写成类型、Lint、测试的，一律转成代码然后删掉散文。
- **禁止并删除绝大多数代码注释（`/no-comments`）**：Agent 极度擅长模仿仓库里的现有模式。一条看似无害的“临时 workaround 注释”就像病毒和杂草，会被下一个 Agent 复制并迅速蔓延到整个仓库。
- **快速补丁有害（Quick Fixes Considered Harmful）**：过去人类打创可贴式补丁是因为没时间做正确的事；Agent 彻底改变了成本结构。要求 Agent“做最小最快改动”反而会诱发坏模式扩散——**宁可让 Agent 做彻底的根因重构，也不要打补丁**。

---

## 四、突破核心瓶颈：验证（Verification）与可信赖循环

土豆姐深受安迪·格鲁夫《高效能管理》（*High Output Management*）中**“三分钟煮鸡蛋”**案例的启发：烤面包和泡咖啡再快，决定整份早餐交付时间的永远是耗时最长的“煮鸡蛋”（Limiting Step）。

### 1. 验证是一切自动化的前置条件
- **没有自验证的并行只会加速制造垃圾（Slop）**：Agent 写代码极快，但复现和验证最耗时。只有先让 Agent 拥有与人类同等的验证能力，你才能从“保姆（Babysitter）”升级为“管理者”。
- **先做深，再做宽（Depth First, Not Breadth First）**：不要一上来盲目开几十个并行 Agent 铺摊子，而应先在单个问题上做深（如 Best-of-N 竞速、深度调试、完整验证），把信任度拉满后再扩展并行度。

### 2. Build the Lever（打造杠杆）：CLI > Markdown
- **给 Agent 与你完全相同的信号**：就像她在 Cursor 解决 Electron 内存与性能问题时打造的 `/control-glass` 技能，通过 Chrome DevTools Protocol（CDP）让 Agent 能自己点击、输入、抓无障碍树、截图录屏、限速、抓 CPU Profile 和堆快照。
- **Agent 友好的 CLI 设计原则**（而非让 Agent 每次临时写脚本）：
  - 遵循深模块（Deep Modules）哲学，易于组合；
  - 有破坏性副作用的命令提供 `--dry-run`；
  - 用子命令渐进式披露功能，提供详尽的 `--help`；
  - 返回机器可读格式（如 JSON）；
  - **报错信息必须极具指导性，直接告诉 Agent 下一步该做什么**。
- **Feature Map（物化记忆）**：代码库本身就是最真实的长期记忆，Feature Map 则是写进 Skill 里的压缩版产品功能地图（功能入口、CLI 操作路径、已知坑点），大幅节省上下文 Token，并通过定时任务 `/maintain-verification-skill` 每日保鲜。

### 3. 信任但验证（Trust, But Verify）与自主流水线
- **产物胜过雄辩（Artifacts > Explanations）**：不要听 Agent 嘴上说“我修好了”，必须要求它交出可检验的证据：失败与通过的测试、修复前后的录屏/截图、CPU Trace、堆快照，以及长任务决策日志（`/show-me-your-work`）。
- **每一步都有权叫停产线（Stop the Line）**：她在 Cursor/Grok Bot 上搭建的自动化维护流水线（Benny）分为 `Triage（分诊）→ Repro（云端实机复现两次并录屏）→ Fix（修复并验证）→ PR` 四个阶段，任何一环发现“非 Bug / 无法复现 / 改动风险过高”都直接中止，在最低成本阶段拦截缺陷。
- **云端 Agent（Cloud Agents）优于本地 Worktree**：本地 git worktree 受限于磁盘与算力，通常顶多跑十来个；把开发环境做好并镜像化后，上云端沙盒才能实现百级并发与自动化 Routine。
- **实战教训（StyleX 迁移）**：一次性用 Agent 迁移整个 UI 库虽然像素级对齐、PR 高达 40 万行，但线上 dogfooding 暴露了隐藏的 z-index 与全局样式冲突，排查成本极高。随后改为**每天自动迁移一个叶子组件**、附带明暗主题与全交互状态对比录屏——**永远在最低成本的颗粒度上捕获缺陷**。

---

## 五、协作艺术：如何监督比你更聪明的 Agent

> *"This is the art of supervising someone smarter than you, on a codebase you haven't written yourself, and where humans can no longer fit the entire mental model of the codebase in their head."*

### 1. Deepcoding：倒转“痛苦金字塔”
- **Vibecoding 的陷阱**：只给模糊终点、不给实现约束，适合快速探索，但在大型生产仓库中会迅速滑入“痛苦金字塔”——Agent 四处 grep 把历史技术债和糟糕范例（如滥用 `useEffect`）吸进上下文，生成更多同类垃圾。
- **Deepcoding**：把金字塔倒过来，**在 Agent 写第一行代码前，先前置注入高信号上下文与约束**，保持上下文纯净。

### 2. 间接提示（Indirect Prompting）：防止“知识的诅咒”
- 资深工程师往往有“知识的诅咒”，容易微操（micromanage）模型，把自己的错误假设强加给它，反而限制了前沿模型的上限。
- **最高频提示词（`/in-your-own-words`）**：
  > *"Restate in your own words what you think my goals are and what the problem I'm trying to solve is."*
  让 Agent 先用自己的大白话把嘈杂的 Slack 讨论或需求压缩成结构化问题陈述——既能立刻纠偏，又不暴露人类先入为主的偏见。

### 3. 代码即规划（Planning Through Code）
- **为什么警惕抽象的 Plan Mode**：冗长的抽象文字计划只会制造“我很有产出”的幻觉，且容易过度规定实现细节、却遗漏关键约束。
- **放弃纯文字对抗审查**：土豆姐在 2026 年 11 月明确反思，**多模型对抗审查（Adversarial Reviews）大多是在浪费 Token**，模型容易臆想根本不会发生的理论边界；把这些 Token 投入到**实证运行（Empirical）+ 形式化验证（Formal）**回报高得多。
- **三大“用代码规划”利器**：
  1. **README 驱动开发 + Diátaxis 文档框架（`/technical-writing`）**：写公共库/框架时先写给用户看的 Tutorial，严格区分 Tutorial / How-to / Reference / Explanation 四类文档，倒推最优雅的 API 设计。
  2. **原型竞技场（Prototyping & `/arena`）**：不要接受 Agent 给出的第一个方案！并行跑 2–5 个不同实现或 UI 变体，放在切换器后面直接用 `/control-app` 实测、录屏、量性能，用实证数据选优。
  3. **架构设计闭环（`/architect`）**：先调研现状（`/how` & `/why`）→ 多模型并行只写**调用方草图 + 核心类型定义 + 公共函数签名** → 跨模型评审综合 → 填写真实实现；**一旦实现中发现到处需要 `any`、强转或打补丁，说明架构已错，果断全部推倒重来**。

### 4. 不逐行读代码，却深刻理解系统
土豆姐的终极愿景是：*“Agent 写完所有代码，人类不需要读大部分代码，但依然深刻理解它，且代码安全、快速、正确。”*
为此她用 4 个技能持续刷新自己的心智模型：
- **`/how`**：并发探索子系统运行时机制；
- **`/why`**：跨 Git、PR 评论、Linear、Notion、Slack、Datadog、Sentry 并发溯源“当年为什么这么设计”；
- **`/teach`**：让 Agent 用直白语言讲清权衡（Tradeoffs），这个过程同时也能倒逼 Agent 自己查证代码而非胡编；
- **`/statechart`**：把代码里隐含的状态机渲染成直观的状态图，将人类评审面从上万行代码压缩到一张业务流转图。

---

## 六、表达力、品味与团队级自动化

### 1. 词汇量与品味：你只能 Prompt 你能想象的东西
- **“学了十年编程，结果终极技能是英语写作（清晰表达）。”**
- **学习精准的专业词汇（Learn More Words）**：告诉 AI“我不喜欢这个 UI，屏幕上东西太多了”远不如直接说 **`diegetic UI`**；同理，掌握 `coyote time`、`hitstop`、`perceived latency`、`optimistic UI`、`progressive disclosure`、`linearizability`、`deadlock freedom` 等领域概念，能极大压缩沟通熵、精准唤出高质量实现。
- **配合 `/reframe` 与 `/sharpen`**：当你心里有模糊直觉却说不清时，先让 Agent 帮你重构与锐化 Prompt。
- **拥抱“妄想级目标”与“实证口令”**：
  - 敢提带点妄想的目标：*“把它提速 100 倍”*、*“删掉一半代码且不破坏任何功能”*、*“把我们修过的每个 Bug 都变成属性测试”*；
  - 提示词作弊码：高频加入 **`be empirical`** / **`prove empirically`**（实证证明）。
- **拥抱可控混沌（Embrace the Slop）**：有时不写死 Spec、像绘画的 Speedpainting 一样先快速跑出可触摸的原型，反而能更快看清自己真正想要什么。

### 2. 自动化与多人协作（Grok Bot & Multiplayer Agents）
- **自动化心智模型：先定目标（Goal），再谈流程（Process）**：不要把“填表/发邮件”当目标，而要锚定业务终点（增收/降本/提体验）；用语音口述脑暴（Brain Dump）把隐性决策规则倒给 Bot，再让它反问你遗漏的边界条件。
- **用代码固化 Routine 省 Token**：让 Bot 把重复性工作流改写成确定性脚本并存到私有 GitHub 仓库，既稳定一致又大幅节省 Token（结合事件触发替代高频定时轮询）。
- **Multiplayer Agents 打破《人月神话》**：团队 28 人在同一个多人 Agent 项目聊天室里，用 69 天从零重写整个 Cursor（Grok Build），性能提升 3–10 倍——所有人与所有人的 Agent 在工作发生的现场实时协作，彻底消灭站会与信息同步内耗。

---

## 七、未来预判：编程语言复兴与重写一切

1. **编程语言即 Agent Harness（`potetolang` 方向）**：土豆姐正在设计一门新的编程语言。她认为未来的编程语言创新将迎来文艺复兴——**你选择的语言本身就是最强的 Agent 护栏**（兼顾 Rust 级的性能与强约束、极简的设计空间、极佳的反馈与诊断体验）。
2. **形式化验证的 ROI 彻底反转**：过去验证 8,700 行 C 代码的 seL4 内核需要 25 人年（每行代码配 23 行证明），但 Agent 极大压低了编写与维护形式化规约的成本。尽管形式化验证不能证明“规格本身符合人类需求”（仍需结合实证运行与状态图评审），但分层防御会让软件可靠性迈上新台阶。
3. **重写一切软件的时代到来**：*"We are entering a renaissance in programming language and runtime research, and a golden age of software testing and verification. It's time to rewrite all software."*

---

## 八、实战工具箱：pstack 技能地图与可直接复用的黄金 Prompt

### 1. `pstack` 核心技能速查
- **总控与原则**：`/poteto-mode`（按任务条件加载 23 套 Playbook，并要求回复末尾点名生效的工程原则）、`/poteto-help`、`/automate-me`（从历史对话提炼个人专属模式）
- **验证与形式化**：`/create-verification-skill`、`/maintain-verification-skill`、`/create-formal-verification-skill`（TLA+）、`/statechart`（状态图可视化）
- **认知与规划**：`/in-your-own-words`、`/reframe`、`/sharpen`、`/how`、`/why`、`/teach`、`/recall`、`/architect`、`/arena`
- **交付与治理**：`/tdd`、`/show-me-your-work`（追加式决策日志）、`/technical-writing`（Diátaxis）、`/unslop`（去 AI 味）、`/no-comments`、`/reflect`

### 2. 可直接复制使用的 6 个黄金 Prompt（中文版）

#### Prompt 1：清理仓库非结构化文本 + 盲测消融评估（320 万浏览爆款）
```text
审计本仓库中所有面向 Agent 的非结构化文本（AGENTS.md、Skills、Cursor Rules、架构/规格说明 Markdown 文档），尽可能将其替换为可执行代码、类型定义、Lint 规则和自动化测试。然后通过实证实验证明，究竟哪些文本真正值得占用上下文窗口。

1. 盘点清单（Inventory）：列出每一份文档、规则和 Skill 文件及其字节大小，并将其中每一条声明归类为以下三类之一：
   - 重复阐述已有代码或类型的内容（直接删除）
   - 可通过机械手段强制执行的约束（先转化为 Linter、编译器检查、强类型 API 或测试，再删除对应文字）
   - 不可化约的主观判断（仅在足够精简的前提下作为保留候选）

2. 精简与代码化执行（Prune and enforce）：优先把可强制执行的规则迁入 CI / Lint / 测试，删掉冗余散文，将根目录指令压缩到仅保留自动化工具无法捕获的部分。

3. 在决定保留任何剩余的指令/Skill 之前，运行盲测消融评估（Blinded ablation eval）：
   - 从本仓库挑选 1 到 2 个有代表性的真实任务，并配备客观评分标准和压力测试。
   - 运行前预先注册裁剪规则（例如：除非较大文本组的中位数得分比精简组高出至少 2 分，否则直接删掉较大文本组）。
   - 在完全干净的提交上，对仅在待测文本上有差异的三种条件各运行 3 次全新、相互隔离的重复实验：
     - A 组：当前全量指令 / Skills
     - B 组：仅保留领域特定指令
     - C 组：仅保留最精简的根目录指令（0 Skills / 无额外文档）
   - 审计对话记录以排查泄漏（核实哪些文件确实被 Agent 打开阅读过，而不是仅仅挂在系统提示词里）。
   - 仅基于脱敏后的 Diff 和构建产物进行盲评（隐去分支名、提交 SHA 和备注），由独立的评审模型 + 自动化探针测试联合打分。

4. 输出最终评分卡，列出哪些文档/Skill 从未被打开过、哪些额外文本起到了正向或负向作用，并删除所有未通过预注册裁剪规则的内容。将反复出现的失败模式转化为测试或 Lint 规则，而不是再写新的说明文字。
```

#### Prompt 2：将代码库重构得对 Agent 更友好
```text
1. 翻阅我在聊天记录和 PR Review 中对代码、架构与 PR 给出过反馈的评论。
2. 分析我过去的对话记录，总结我是如何引导和纠正 Agent 的。
3. 检查历史提交，找出 Agent 最常踩的坑，然后提出一份重构方案，让我负责的代码变得对 Agent 更友好（更强的类型约束、明确的不变量、自定义 Lint 规则、清晰的模块边界）。对于开放性问题，请通过写原型验证来回答，而不是把问题抛回给我，并用真实数据支撑你的方案。
4. 开始动手之前，先用你自己的话复述一遍需求，与我确认目标。
```

#### Prompt 3：间接意图对齐（防理解偏差）
```text
请阅读这段讨论串/Issue，用你自己的大白话复述一遍：你认为我的核心目标是什么，以及我真正想解决的底层问题是什么。先不要开始写代码。
```

#### Prompt 4：实证式性能/功能开发闭环
```text
优化我们应用的首次加载时间。首先使用我们的验证 CLI 采集当前现状的性能 Trace，找出可优化的机会点；然后做有针对性的修复，并运行多组并行验证，用实证数据证明性能确实获得了提升。
```

#### Prompt 5：挖掘隐性边界条件（流程自动化前）
```text
帮我找出这个流程中我还没有告诉你的隐性细节。请围绕“我如何做决策、从哪里获取信息、如何验收结果、以及什么情况下你应该找我求助”向我提问。每次只问一个问题，然后带我推演几个真实案例，让我先给反馈，再把流程自动化。
```

#### Prompt 6：妄想级重构与验证指令
```text
- 把这个模块提速 100 倍（用修改前后的性能 Trace 做实证证明）。
- 删掉一半代码，同时保证不破坏任何现有功能。
- 把我们历史上修过的每一个 Bug 都转化为属性测试（Property Test）。
- 找出系统中所有隐含的不变量（Invariants），对它们进行形式化证明，或者找出反例。
```

---

## 九、核心原文索引（X Articles & 重磅推文）

1. **deepcoding**（2026-01-22）：[原推](https://x.com/poteto/status/2014257661035094246)
2. **Coding is Dead, Long Live Engineering**（2026-01-24）：[原推](https://x.com/poteto/status/2014823103239749881)
3. **How I Use Cursor**（2026-05-26）：[原推](https://x.com/poteto/status/2058975157503570132)
4. **Loops You Can Trust**（2026-06-25）：[原推](https://x.com/poteto/status/2069824386283319343)
5. **The Complete Guide to pstack Pt. 1（Verification is all you need）**（2026-09-01）：[原推](https://x.com/poteto/status/2094457600259842065)
6. **The Complete Guide to pstack Pt. 2（The art of supervising someone smarter than you）**（2026-09-10）：[原推](https://x.com/poteto/status/2097732320606507506)
7. **Coding is dead, long live Coding**（2026-09-26）：[原推](https://x.com/poteto/status/2103571281014861957)
8. **信任倒金字塔与代码库 Agent 友好化**（2026-10-17）：[原推](https://x.com/poteto/status/2111133080526495985)
9. **反快速补丁（Quick Fixes Considered Harmful）**（2026-11-15）：[原推](https://x.com/poteto/status/2121646643124809848)
10. **AIE 演讲《All Code Is Slop (Except Mine)》**（2026-11-15）：[原推](https://x.com/poteto/status/2121673563489140863)
11. **Automate Anything with Grok Bot**（2026-11-19）：[原推](https://x.com/poteto/status/2123159537016533493)
12. **清理非结构化文本与盲测消融评估 Prompt**（2026-12-04）：[原推](https://x.com/poteto/status/2128595523787431957)
13. **终结“软件工厂”空谈：七层确定性工程技术栈**（2026-12-08）：[原推](https://x.com/poteto/status/2130046873268334977)
14. **28 人 69 天用 Multiplayer Agents 重写 Cursor**（2026-12-08）：[原推](https://x.com/poteto/status/2130034239722971458)
