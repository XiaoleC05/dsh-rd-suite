# dsh-rd-suite

DeepSeek Harness 的研发模式：一个插件，把「分级 → 侦察 → 实现 → 验证 → 独立验收 → 交付」固化成流程，并接上 GitHub Issue 优先流程。

装上它，你在 DSH 里多一个可选的 Agent 预设（研发模式），以及 1 个工具、8 个技能和侧栏入口。

## 它解决什么

| 问题 | 这里的做法 |
|---|---|
| 上手就改代码，改完说不清对不对 | 先分级（L0–L3），L2/L3 先出规格卡与验收标准，改完逐条给证据 |
| 一个仓库从没碰过，不知道从哪看 | 仓库地图按预算输出骨架，先看结构再决定读哪几段 |
| 交付时说不清做了什么 | 交付报告固定写结论、改动、验收、审计四行 |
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
| 8 个技能 | 按需加载 | 规格与方案、隔离工作区、编码规范、测试与调试、数据、Web、AI、生态、自检 |
| 侧栏面板 | rd-hub | 概览、模式说明 |
| 文档检索 | context7 MCP | 查库文档；未连不影响其它能力 |

## 使用场景

**日常小改**
说清要改什么即可。L0/L1 不写规格卡，直接改、直接验。

**接手陌生仓库**
先让它出仓库地图与依赖关系，再挑一处改动。技能 `rd-spec` 会先给两三个方案。

**缺陷排查**
走 `rd-testing` 的四阶段调试：稳定复现 → 定位到文件与行 → 最小修复 → 补一条会在旧代码上失败的测试。

**带 GitHub 流程交付**
L2 以上会自动走 Issue 优先流程：一个模块一个 Issue，一次原子提交，一个 PR。

## 配置

| 配置 | 默认 | 作用 |
|---|---|---|
| `githubIssueFirstWorkflow` | `false` | 兼容旧预设的开关，新模式恒为开启 |

## 故障排查

| 现象 | 先查 |
|---|---|
| 侧栏没有图标 | 宿主日志里有没有 `dsh-rd-suite: failed to import`；依赖装没装 |
| 工具列表里没有 `github_workflow` | 预设是否选中研发模式；插件是否启用 |
| `git push` 报连不上代理 | 关掉代理软件后清 `http.https://github.com.proxy`，或启动代理 |

## 结构

| 目录 / 文件 | 作用 |
|---|---|
| `index.js` | **融合插件**：组合 `github/` 成员与只读状态路由 |
| `code-pipeline/` | 只读状态路由、信任闸门与工作区根策略 |
| `github/` | `github_workflow` 工具与 Issue 优先提示词 |
| `client-sources/hub-rd.js` | 研发工作台入口页（唯一侧栏图标 + 概览） |
| `client-sources/code-pipeline.js` · `github.js` · `cards.js` | 代码修正已无界面（只剩注入占位）、GitHub 设置行、模式卡片增强（`cards.js` 由 `scripts/vendor-cards.mjs` 生成） |
| `client.js` | 合并后的浏览器模块（`node scripts/build-client.mjs` 生成，勿手改） |
| `skills/` | 预设按包名解析到的 rd-* 技能目录 |
| `test/` | 入口页、代码审计、技能规范与 AIGC 检查脚本的校验（`node --test`） |
| `scripts/push-via-api.mjs` | `git push` 被链路掐断时的回退：校验快进后用 Git Data API 推送并提示对齐 |
| `scripts/smoke-install.mjs` | 按 files[] 装出最小副本并试加载，验证工具与路由都注册上 |
| `scripts/verify-package.mjs` | 打包校验：files 覆盖、技能 frontmatter、成员目录、client.js 新鲜度 |
| `scripts/flow-drill.mjs` | 全流程演练：假 git/gh 跑通建单、分支、PR、合并、关闭七步 |
| `scripts/doc-cmd-check.mjs` | 校验文档里的示例命令：脚本存在、参数有出处 |
| `scripts/board.mjs` | 刷新 README 里的进度块（标记之间替换，幂等） |
| `scripts/release.mjs` | 版本推进：每 10 轮 minor，其余 patch，同时改清单与 CHANGELOG 骨架 |
| `lib/` | 共享底座：错误码表、体积上限与超限策略、重试与降级判定、工具耗时统计 |
| `locale/` | 面板文案的中英词条（按语言分文件） |
| `icon.svg` | 插件图标源文件（面板内用的是内联 SVG，同一套线条） |
| `LICENSE` | MIT 许可证，npm 发布必需 |
| `docs/INDEX.md` | 文档索引：每份文档一句话说明 |
| `docs/REGISTRY.md` · `docs/OVERFLOW.md` · `docs/SKILL-VERSIONS.md` | 能力登记簿、超限说明与技能版本对账表 |
| `README.md` | 本文件：安装、结构、能力与门禁 |
| `docs/` | 开发者文档：`DESIGN.md`、`DETAIL.md`、`CHANGELOG.md`、`ITERATION.md`、`ITERATIONS.md`、`CHECKLIST.md`（**不随 npm 包分发**） |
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
| `scripts/preflight.mjs` | 交付门禁：打包、冒烟、流程演练、文档示例、CI 覆盖五合一 |
| `scripts/health.mjs` | 横向体检：宪章体积、技能、测试、打包缺口四项 |
| `scripts/repo-map.mjs` | 仓库地图：文件 + 顶层符号 + 行数，按字符预算输出，给侦察用的骨架 |
| `scripts/secret-scan.mjs` | 提交前密钥扫描：厂商前缀、私钥块、键名 + 高熵值，命中打码输出 |
| `scripts/commit-msg.mjs` | 提交信息校验：类型白名单、header 70+、footnote，并推导 semver 与 CHANGELOG 条目 |
| `docs/REFERENCES.md` | 参考项目调研：取用了哪些高星项目、哪些没取用及理由 |
| `docs/ITERATION.md` · `docs/ITERATIONS.md` · `docs/CHECKLIST.md` | 迭代协议、逐轮账本与体检清单（仅仓库） |
| `cordis.patch.yml` | 上面 3 行的完整声明，头部有相对官方 `ptc` 预设的差异表 |
| `docs/` | 同上：设计、明细与变更记录，仓库内保留、发布时排除 |

| `scripts/rd-doctor.mjs` | 六项自检合一个入口：工具清单 / 技能版本 / 引用完整 / git 网络 / CI 覆盖 / 交付门禁 |
| `scripts/perf-budget.mjs` | 给自检入口与全量测试设耗时预算，专抓「悄悄慢一个数量级」 |

## 依赖与联网

本插件不承诺零依赖或完全离线。按能力分三档，装之前对号入座：

| 能力 | 要网络吗 | 要额外依赖吗 | 说明 |
|---|---|---|---|
| 面板、技能、状态路由 | 不要 | 不要 | 纯本地文件与浏览器模块 |
| GitHub 流程 | 要 | 要 `gh` CLI | 无网络或未登录时 precheck 会失败，此时只做本地改动 |
| context7 文档检索 | 要 | MCP 连接 | 未连时不影响其它能力 |

引入新依赖的门槛写在 [docs/REFERENCES.md](docs/REFERENCES.md) 的判断标准里：说清装什么、解决什么、缺失时降级成什么。

## 可选能力（默认禁用）

| 能力 | 启用方式 | 什么时候启用 |
|---|---|---|
| playwright MCP（真实浏览器） | 删掉 `cordis.patch.yml` 里 `playwright-mcp` 行的 `disabled: true`，重载 bundle | 需要网站视觉验证时（rd-web 的截图检查） |
| codebase-memory MCP（代码图谱） | 同上，改 `codebase-memory-mcp` 行 | 仓库大到 grep 不够用时 |
| worktree 隔离工具（官方实验） | `plugin_manager set_bundle target=@deepseek-ai/dsh-experimental-tool-worktree enabled=true` | L3 高风险多文件改动 |
| 持久终端（官方实验） | `plugin_manager set_bundle target=@deepseek-ai/dsh-experimental-terminal-bundle enabled=true` | 需要 REPL、调试器、交互式输入 |
| 历史会话搜索（官方实验） | `plugin_manager set_bundle target=@deepseek-ai/dsh-experimental-session-search enabled=true` | 需要跨会话检索（约 940 token/请求） |
| crisp-quality-gate（用户自研） | `plugin_manager set_bundle target=@local/crisp-quality-gate enabled=true` | 需要最终回答质量门禁（每次回答约 1.8k token 评审） |

实验插件随 Desktop 安装但默认关闭；宿主版本没有对应 bundle 时先用 `plugin_manager` 的 list_bundles 确认。
PTC 执行器待宿主提供 `@deepseek-ai/dsh-tool-executor-ptc` 包；提供后删掉 `tool-executor-ptc` 行的 `disabled: true` 即启用。


## 注意

- 一个 bundle 只有一个浏览器模块（模块 id = 包名）。
- 预设行与 context7 行是 DSH 机制要求的独立行，不能并入融合主体。
- `client-sources/cards.js`、`VENDORED` 常量与 `@local/dsh-rd-mode-cards` 这个客户端插件 id 都是历史命名，改名要同时改 `scripts/vendor-cards.mjs` 并重新生成。

## 许可

MIT。版权归 XiaoleC05。

开发过程文档（迭代协议、逐轮账本、体检清单、设计说明）留在仓库的 `docs/` 里，不随 npm 包分发。
