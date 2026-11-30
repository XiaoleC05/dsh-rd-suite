# dsh-rd-suite

DeepSeek Harness 的研发模式：一个插件，把「分级 → 侦察 → 实现 → 验证 → 独立验收 → 交付」固化成流程，并接上 GitHub Issue 优先与长期记忆。

装上它，你在 DSH 里多一个可选的 Agent 预设（研发模式），以及 7 个工具、13 个技能和侧栏入口。

## 它解决什么

| 问题 | 这里的做法 |
|---|---|
| 上手就改代码，改完说不清对不对 | 先分级（L0–L3），L2/L3 先出规格卡与验收标准，改完逐条给证据 |
| 一个仓库从没碰过，不知道从哪看 | 仓库地图按预算输出骨架，先看结构再决定读哪几段 |
| 交付时说不清做了什么 | 交付报告固定写结论、改动、验收、审计四行 |
| 跨会话接着做，上下文全丢 | 长期记忆按模板/坑/修法/策略四类存，开工前先检索 |
| Issue、分支、提交、合并各做各的 | GitHub 流程固化为 7 步，一步不落 |

## 安装

**从 npm（推荐）**

```bash
plugin_manager install_bundle target=dsh-rd-suite
```

**从 tgz 文件（不联网分发）**

```bash
plugin_manager install_bundle target=file:C:\path\dsh-rd-suite-<版本>.tgz
```

**从本地目录（开发时）**

```bash
plugin_manager install_bundle target=link:D:\path\dsh-rd-suite
```

安装后重启 DSH。侧栏出现研发工作台图标，预设列表里多一个「研发模式」。

## 装完你得到什么

| 能力 | 形态 | 说明 |
|---|---|---|
| 研发模式预设 | Agent 预设 | 分级、流水线、关卡、报告模板都在预设的提示词里 |
| GitHub 流程 | `github_workflow` 工具 | 预检 → 建单 → 分支 → 提交 → PR → 合并 → 关单 |
| 长期记忆 | `memory_*` 六件套 | save / search / list / read / export / import |
| 13 个技能 | 按需加载 | 规格、计划、隔离工作区、调试、测试、数据、Web、AI、降重、自检、复盘、生态 |
| 侧栏面板 | rd-hub | 概览、记忆库、模式说明 |
| 文档检索 | context7 MCP | 查库文档；未连不影响其它能力 |

## 使用场景

**日常小改**
说清要改什么即可。L0/L1 不写规格卡，直接改、直接验。

**接手陌生仓库**
先让它出仓库地图与依赖关系，再挑一处改动。技能 `rd-plan` 会先给两三个方案。

**缺陷排查**
走 `rd-debug` 四阶段：稳定复现 → 定位到文件与行 → 最小修复 → 补一条会在旧代码上失败的测试。

**带 GitHub 流程交付**
L2 以上会自动走 Issue 优先流程：一个模块一个 Issue，一次原子提交，一个 PR。

## 配置

| 配置 | 默认 | 作用 |
|---|---|---|
| `memory` | 自动 | 长期记忆的存储位置与上限 |
| `githubIssueFirstWorkflow` | `false` | 兼容旧预设的开关，新模式恒为开启 |
| 风格判定 | 库函数 | `lib/style-gate.js` 的 `checkStyle` 给交付前的文本打分，不拦截生成 |

## 故障排查

| 现象 | 先查 |
|---|---|
| 侧栏没有图标 | 宿主日志里有没有 `dsh-rd-suite: failed to import`；依赖装没装 |
| 工具列表里没有 `github_workflow` | 预设是否选中研发模式；插件是否启用 |
| `git push` 报连不上代理 | 关掉代理软件后清 `http.https://github.com.proxy`，或启动代理 |
| 记忆里搜不到旧结论 | 换机器要 `memory_export` / `memory_import` |

## 结构

| 目录 / 文件 | 作用 |
|---|---|
| `index.js` | **融合插件**：组合 `code-pipeline/` 与 `github/` 两个成员，并在写文件后自动格式化 |
| `code-pipeline/` | 代码标准化工具与只读工作区路由 |
| `github/` | `github_workflow` 工具与 Issue 优先提示词 |
| `memory/` | 长期记忆：技术模板、踩坑、bug 修复方案、策略模式，存 `~/.dsh/rd-suite/memory.json`；工具 `memory_save` / `memory_list` / `memory_search` / `memory_read` / `memory_import` / `memory_export`；只读路由 `/dsh-rd-memory/api/{list,entry,stats,export}` 供侧栏面板使用；`/dsh-code-pipeline/api/status` 给概览提供版本与账本进度 |
| `client-sources/hub-rd.js` | 研发工作台入口页（唯一侧栏图标 + 概览） |
| `client-sources/code-pipeline.js` · `github.js` · `cards.js` | 代码修正已无界面（只剩注入占位）、GitHub 设置行、模式卡片增强（`cards.js` 由 `scripts/vendor-cards.mjs` 生成） |
| `client.js` | 合并后的浏览器模块（`node scripts/build-client.mjs` 生成，勿手改） |
| `skills/` | 预设按包名解析到的 rd-* 技能目录（含 rd-copy：文案去 AI 味、AIGC 自检、降重） |
| `test/` | 入口页、代码审计、技能规范与 AIGC 检查脚本的校验（`node --test`） |
| `scripts/aigc-check.mjs` | 文案 AIGC 自检：套话、连接词、模板开头、重复片段与句长分布，0–100 分 |
| `scripts/push-via-api.mjs` | `git push` 被链路掐断时的回退：校验快进后用 Git Data API 推送并提示对齐 |
| `scripts/smoke-install.mjs` | 按 files[] 装出最小副本并试加载，验证工具与路由都注册上 |
| `scripts/verify-package.mjs` | 打包校验：files 覆盖、技能 frontmatter、成员目录、client.js 新鲜度 |
| `scripts/dup-check.mjs` | 跨文件重复段落检测（降重的另一半） |
| `scripts/audit-changed.mjs` | 只审 git 改动过的代码文件（交付前的轻量复查） |
| `scripts/flow-drill.mjs` | 全流程演练：假 git/gh 跑通建单、分支、PR、合并、关闭七步 |
| `scripts/memory-recall.mjs` | 记忆召回基准：top1 准确率与 MRR，低于阈值即失败 |
| `scripts/doc-cmd-check.mjs` | 校验文档里的示例命令：脚本存在、参数有出处 |
| `scripts/board.mjs` | 刷新 README 里的进度块（标记之间替换，幂等） |
| `scripts/release.mjs` | 版本推进：每 10 轮 minor，其余 patch，同时改清单与 CHANGELOG 骨架 |
| `lib/` | 共享底座：错误码表、体积上限与超限策略、重试与降级判定、工具耗时统计 |
| `locale/` | 面板文案的中英词条（按语言分文件） |
| `icon.svg` | 插件图标源文件（面板内用的是内联 SVG，同一套线条） |
| `LICENSE` | MIT 许可证，npm 发布必需 |
| `docs/INDEX.md` | 文档索引：每份文档一句话说明 |
| `docs/REGISTRY.md` · `docs/OVERFLOW.md` · `docs/SKILL-VERSIONS.md` · `docs/glossary.json` | 术语表、超限说明与技能版本对账表 |
| `README.md` | 本文件：安装、结构、能力与门禁 |
| `docs/` | 开发者文档：`DESIGN.md`、`DETAIL.md`、`CHANGELOG.md`、`ITERATION.md`、`ITERATIONS.md`、`CHECKLIST.md`（**不随 npm 包分发**） |
| `scripts/charter-overlap.mjs` | 宪章与技能的行文重叠检查（12 字以上成句重复） |
| `scripts/ci-parity.mjs` | CI 覆盖度：workflow 是否跑构建 / 测试 / 全量门禁 |
| `scripts/claim-audit.mjs` | 无证据断言审查：结论句必须邻近有证据 |
| `scripts/git-net-check.mjs` | git 凭据与网络自检（凭据助手 / 代理 / TLS 后端） |
| `scripts/link-check.mjs` | 文档引用完整性：链接与仓库路径是否指向存在的文件 |
| `scripts/release-notes.mjs` | 从 CHANGELOG 生成用户向发布说明草稿 |
| `scripts/skill-cost.mjs` | 技能正文与 references 的体积与 token 粗估 |
| `scripts/skill-hits.mjs` | 按轮次统计技能命中率（区分显式没用与漏记） |
| `scripts/skill-usage.mjs` | 按可观测引用量给出技能合并 / 瘦身建议 |
| `scripts/skill-version.mjs` | 技能版本号与版本表生成、校验 |
| `scripts/tool-inventory.mjs` | 工具清单与文档对账 |
| `scripts/rollback-drill.mjs` | 回滚演练：临时仓库里真跑 revert，验证树还原且历史保留 |
| `scripts/round-report.mjs` | 单轮评估报告：证据四段（做了什么 / 验证数据 / 判据 / 结论） |
| `scripts/ledger.mjs` | 账本维护：`--list` 查状态、`--mark` 改状态、`--append-round` 追加轮次 |
| `scripts/resume.mjs` | 中断恢复摘要：已做轮次、漏记检测、下一条待做 |
| `scripts/preflight.mjs` | 交付门禁：文档分数、重复、术语、打包、冒烟、流程演练六合一 |
| `scripts/term-check.mjs` | 术语一致性：按 docs/glossary.json 查同义词变体 |
| `scripts/health.mjs` | 横向体检：宪章体积、技能、测试、文档分数、打包缺口、术语漂移六项 |
| `scripts/repo-map.mjs` | 仓库地图：文件 + 顶层符号 + 行数，按字符预算输出，给侦察用的骨架 |
| `scripts/secret-scan.mjs` | 提交前密钥扫描：厂商前缀、私钥块、键名 + 高熵值，命中打码输出 |
| `scripts/commit-msg.mjs` | 提交信息校验：类型白名单、header 70+、footnote，并推导 semver 与 CHANGELOG 条目 |
| `docs/REFERENCES.md` | 参考项目调研：取用了哪些高星项目、哪些没取用及理由 |
| `docs/ITERATION.md` · `docs/ITERATIONS.md` · `docs/CHECKLIST.md` | 迭代协议、逐轮账本与体检清单（仅仓库） |
| `cordis.patch.yml` | 上面 3 行的完整声明，头部有相对官方 `ptc` 预设的差异表 |
| `docs/` | 同上：设计、明细与变更记录，仓库内保留、发布时排除 |

| `scripts/rd-doctor.mjs` | 七项自检合一个入口：工具清单 / 技能版本 / 宪章重叠 / 引用完整 / git 网络 / CI 覆盖 / 交付门禁 |
| `scripts/perf-budget.mjs` | 给自检入口与全量测试设耗时预算，专抓「悄悄慢一个数量级」 |
| `lib/doc-set.js` | 降重检查共用的默认文档集（README + docs + 技能正文） |
| `scripts/code-dup.mjs` | 源码重复检测（jscpd 包装，重复行占比超 3% 报错） |
| `scripts/near-dup.mjs` | 近似重复检测（SimHash 预筛 + bigram Jaccard，抓机械改写） |

## 依赖与联网

本插件不承诺零依赖或完全离线。按能力分三档，装之前对号入座：

| 能力 | 要网络吗 | 要额外依赖吗 | 说明 |
|---|---|---|---|
| 代码格式化与审计 | 不要 | 随包安装（biome / wasm-fmt 系列） | 装完即可离线用 |
| 记忆库、面板、技能 | 不要 | 不要 | 纯本地文件与浏览器模块 |
| GitHub 流程 | 要 | 要 `gh` CLI | 无网络或未登录时 precheck 会失败，此时只做本地改动 |
| 源码重复检测 `code-dup` | 首次要 | 走 npx 拉 jscpd | 拉过一次后有缓存；无缓存时该检查跳过并写明 |
| context7 文档检索 | 要 | MCP 连接 | 未连时不影响其它能力 |

引入新依赖的门槛写在 [docs/REFERENCES.md](docs/REFERENCES.md) 的判断标准里：说清装什么、解决什么、缺失时降级成什么。


## 注意

- 一个 bundle 只有一个浏览器模块（模块 id = 包名）。
- 预设行与 context7 行是 DSH 机制要求的独立行，不能并入融合主体。
- `client-sources/cards.js`、`VENDORED` 常量与 `@local/dsh-rd-mode-cards` 这个客户端插件 id 都是历史命名，改名要同时改 `scripts/vendor-cards.mjs` 并重新生成。

## 许可

MIT。版权归 XiaoleC05。

开发过程文档（迭代协议、逐轮账本、体检清单、设计说明）留在仓库的 `docs/` 里，不随 npm 包分发。
