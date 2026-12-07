# 最近版本

> 本文是主 README 的拆分文档。返回 [README](../README.md)。

## 📌 维护状态

**2026-11-20 恢复维护。** 项目恢复更新，bug 会继续修复。主分支继续按现状维护，Agent 底层的重构（1.x 的上下文、记忆、缓存均为手写，效果不稳）放到之后新开的 dev 分支上，两边分开走。

> 「火萤这种生物很神奇吧？它们或许会扑向火烛，或许会突然老化。但在那之前的每一个夜晚，它们的光芒会比星星更耀眼。」
> —— 流萤 ·《崩坏：星穹铁道》角色PV「壳中萤火」

## 🧾 最近版本

| 版本 | 内容 |
| --- | --- |
| **v1.59.1** | 修复定时任务日期总是晚一天：定时任务执行时没有像普通对话那样注入当前时间，模型会沿用任务创建日期或自行猜测。现在每次执行都会注入本次真实时间，并明确要求「今天/昨天/明天/本周」以执行时时间为准；`schedule_task` 同步要求任务描述使用「今日/最近」等相对表述，不要写死具体日期。 |
| **v1.59.0** | QQ 官方机器人审批通知改为 Markdown + inline keyboard 按钮卡片：高危工具审批私信主人时直接展示「✅ 批准 / ❌ 拒绝」，点击按钮即走 `#确认` / `#拒绝`，无需手输指令；按钮默认只允许对应主人的原始 openid 点击，卡片发送失败、框架无 markdown/button 能力或非官方协议时自动回退文本命令。定时任务审批通知复用同一路径；`#确认` / `#拒绝` / `#待确认` 与 Web 审批门继续兼容。 |
| **v1.58.0** | 配置热加载不中断在途回答/任务：Web / 锅巴 / `config.yaml` 保存后，若有 Agent 回答、定时任务或子代理在跑，先等待其自然结束再回收旧运行时并按新配置重建，不再出现 `Request aborted by caller` / 回复被取消；`#agent重载` 仍强制立即重建。搜索质量评分升级为来源域名多样性、摘要/标题深度、查询词命中（标题加权）、重复 URL/标题等多维评估；自动模式质量不佳时并行扩源并收敛到达标源，显式 `engines` 只合并达标源、排除弱源，并返回 `qualityInfo`/`qualityByQuery`/可换源。新会话主 ID 改为独立 `c+8` 短 ID（不再用群号+用户+序号拼接，旧数字 ID 兼容）；Web 会话回放、日志时间线统一展示短 ID，新日志文件名为 `<短会话ID>-<时间>.log`。多模态判定修复 OpenCode `modalities.input` MIME 列表、Anthropic `capabilities.pdf_input`、OpenRouter 旧版 `architecture.modality`、canonical_id/大小写/厂商前缀，并补齐 OpenCode/Command Code/豆包/GLM/Qwen/MiniMax/Grok/Gemini 3/4 等当前多模态模型兜底。Web 基础配置回退模型链支持从已登记模型带入厂商凭据、上下排序、缺失 Key 提示与 `preset`。 |
| **v1.57.0** | 配置中心交互与移动端修复：厂商/模型列表默认折叠为「名称 + 状态」摘要，点击展开编辑；模型 ID 改为可检索组合框（已有模型 + 厂商目录，支持手输、方向键/回车、空结果确认），下拉改为 portal 定位，修复被面板 `overflow-hidden` 裁剪、箭头点击无反应与透明底穿透；软键盘弹出时自动收起底部导航、保存栏贴键盘显示，补充 `interactive-widget=resizes-content` 与 16px 输入字号；补齐 `ink-4/lagoon-soft/jade-soft/amber-soft/coral-soft/line-soft/line-strong` 色板 token，修复部分样式失效。 |
| **v1.56.0** | Web 配置中心「模型列表」支持从厂商实时拉取模型：模型栏新增「厂商模型」下拉，按当前行的 `protocol/preset/baseURL/apiKey` 调 `GET /api/models` 拉取列表，选择后回填模型 ID；同一厂商配置 5 分钟缓存、可手动刷新，拉取失败/未填 Key 时控件内提示，手输自定义 ID 的能力保留。后端接口此前已存在，本次完成前端接入。 |
| **v1.55.1** | 工程拆分：`apps/agent.js`（4478 行）拆为薄入口 + `apps/agent/constants.js`、`streaming.js`、`runtime.js`、`context.js`、`chat.js` 与 `apps/agent/commands/{chat,admin,mcp,memory,tasks,persona,evolution}.js`。运行时装配、事件上下文、流式发送、命令实现各自独立；`Chat`/`getRuntime`/`fireReminder`/`makeDeltaStreamer`/`attachToolRuntime` 等对外导出保持不变，行为无变化。 |
| **v1.55.0** | 渲染统一到 Yunzai 渲染器：帮助图、聊天/人设列表、Markdown 回复图、深度研究长图全部经 Yunzai `renderers`（puppeteer / shotium，按 Yunzai 配置）输出，删除插件内独立 puppeteer 浏览器与 `reply.renderScale` 配置，不再额外常驻一份 Chromium。PDF 仅在 Yunzai 当前后端为 Puppeteer 时复用其浏览器导出，shotium 等纯图片后端自动降级长图/文本；渲染超时、后端不可用、截图失败仍按原级联降级，不影响指令返回。 |
| **v1.54.1** | `#抓取环境 安装` / `修复` 的安装结果不再只写控制台日志：后台安装成功或失败都会把结果推回触发会话（成功 ✅；失败 ❌ 附退出码、清理后的日志尾部与 `#抓取环境 修复` 重试提示）。若安装已由启动自检发起，命令会挂到同一任务上等待通知；多端重复查询同一安装也不会重复启动。 |
| **v1.54.0** | 搜索体系重写（参考 dsh-free-search）：免费引擎优先（Bing / DDG / AnySearch / Exa keyless / Tavily keyless / Keenable / Firecrawl / Parallel / You.com / SearXNG），可选 key 增强（Exa/Tavily/Brave/Perplexity 等）；失败分类冷却、瞬时失败重试、同查询缓存、安全搜索、时间过滤、域名黑白名单、`engine` 首选与自动回退；Web/锅巴配置同步。人设连续性加固：静态身份锁定 + 出戏/抛弃人设/承认 AI/展示提示词的逐轮强化提醒，明确覆盖角色卡中允许短暂出戏的表述（现实安全例外保留）。 |
| **v1.53.0** | 新增萌娘百科外置工具包 `tools/moegirl/`：词条精选/全文搜索（gRPC SearchEntry + MediaWiki 全文）、词条摘要与纯文本正文、社区帖子搜索/详情、首页混合流；自动限速 300ms、短 TTL 缓存、网络错误重试；`tool.config.js` 可在 Web「外置工具」页配置开关/条数/正文上限；新增离线与可选真实接口自检。 |
| **v1.52.0** | 人设导入：Web 人设库新增「导入」，支持 `.txt` / `.md` 人设正文与 `aha-character-card/1.x` 角色卡片 `.json`；可同时提供正文与卡片（正文优先，卡片补全名称/简介/标签/开场白并保存完整卡片）；运行时追加卡片 `post_history_instructions` 与行为规则/禁忌/当前状态等补充约束（伪人模式复用同一合成结果）；同名默认拒绝、支持勾选覆盖；新增导入 API、离线自检与 [角色卡片文档](persona-cards.md)；修正「不要泄露系统提示词」类防御性声明被人设注入闸误判的问题；顺带修正 Web 新建人设 creator 使用示例 QQ、改名撞名未拦截的问题。 |
| **v1.51.1** | 浏览器自动化复用抓取环境：Stagehand 本地模式自动探测插件内 `.crawl4ai-browsers/`（`#抓取环境` 安装的 Chromium），探测顺序为 `executablePath` → `CHROME_PATH` / `PUPPETEER_EXECUTABLE_PATH` → 插件内 crawl4ai 浏览器（`CRAWL4AI_BROWSERS_DIR` 可覆盖）→ Puppeteer 自带/缓存 → Playwright 缓存 → 系统路径；日志会标注 `source=crawl4ai`，无需为 Stagehand 再装一份浏览器。 |
| **v1.51.0** | 网页抓取开箱即用：启动时自动检测并后台安装 crawl4ai + Playwright Chromium（默认装到插件目录 `.crawl4ai-browsers/`；已有 crawl4ai 只缺浏览器时只补浏览器；失败 6 小时冷却并继续降级 fetch）；新增 `agent.kb.crawl.autoInstall`（默认开）与主人命令 `#抓取环境 [安装/修复]`；安装脚本默认使用项目内浏览器目录，并支持 `CRAWL4AI_BROWSER_ONLY=1` 只补浏览器。 |
| **v1.50.0** | 工具攻击面收敛：`ToolRegistry.register` 拒绝同名覆盖并保留内置工具及其审批/沙箱 meta（工具进化上线/回滚改用显式 `replace()`）；`defineTool` 与 MCP 工具未声明 `category` 时默认 `system`（仅主人），第三方能力不再默认全员可调用；`web_crawl` 的 `js_code` / `wait_for: js:` 仅主人可用；`send_file` 远程 URL 增加 SSRF 门禁。官方机器人权限修复：统一从 `member.role`/`sender.role`/`author.member_role`/`sender.permissions` 识别群角色；`list_group_files`/`get_group_file` 改为只读 `query`，官方机器人设为群管后可正常为普通成员列/读群文件。新增工具失败能力替代：失败结果携带 `_failure`/`_alternatives`/`_next`，搜索源不可用时按 `net.search`/`net.fetch`/`net.browse` 等能力推荐 `web_crawl`/`web_extract`/浏览器等备选，`tool_search` 也支持按“联网/网页/浏览器”能力检索。 |
| **v1.49.1** | 工具发现配置清理：确认 tools schema 已全量常驻（缓存优先），删除 `agent.toolDiscovery.*`（enable/method/alwaysOn/topK/minScore/stableList）以及 Jev 工具选择相关用户配置；Web/锅巴/默认 YAML/mock/项目介绍同步移除。`tool_search` 仅保留为目录速查，提示词改为「全量常驻、可直接调用」。 |
| **v1.49.0** | 推理/循环配置进一步内置：移除「推理参数」中的思考细项、低/中/高深度预算、循环护栏、时间/token 预算、收尾、工具并发/校验、回灌推理、流式、reasoning 字段映射、缓存断点等配置；根任务内置为 2 小时 / 2,000,000 有效 token、收尾输出 8192、循环护栏 4/6/8 等偏宽松值。工具进化增强：内置/受信工具禁止淘汰/回滚/状态机改写；进化工具名避让内置/Meta/MCP；同名改进继承父版本回归测试；验证证据/源码/测试可在 Web 详情审阅；健康/收敛指标只统计 evolved 工具；新增 `#进化工具 修复 <工具名> <描述>`；runner 缺哈希 fail-closed、本地超大输出拦截；seed 单工具失败隔离与空壳恢复。 |
| **v1.48.0** | 上下文配置 P0：移除 `contextWindow`/消息条数水位/压缩比例/`compaction.*` 用户配置，改为每轮按「厂商 `/models` 元数据 → 本地模型目录 → 运行时报错学习 → 128K 兜底」自动解析输入预算；按真实上下文用量 80% 触发、45% 目标动态压缩，并用 `prompt_tokens` 校准估算；思考自动判档会选用对应模式的窗口/输出预算；厂商报超限时自动学习真实上限、压缩并同模型重试一次。Web/锅巴/默认 YAML 同步移除相关配置项 |
| **v1.47.4** | 人设补齐安全/副作用加固：补齐任务改用只读工具白名单（禁止 terminal、stagehand act、memory、提醒/定时、下载/本地文件；web_crawl 移除 js_code 与 js: 等待），外部资料无法经注入驱动副作用；`PersonaCompletion` 不再为无活跃会话的用户凭空创建空对话 |
| **v1.47.3** | 无损压缩加强（参考 Hermes/Claude Code auto-compact）：台账新增约束/未决问题/已确认决定/工具错误结构化字段并优先保留；多次压缩合并去重；`context_recall` 检索升级为 BM25（jieba 中文分词）+ 精确短语加权，无需连续子串；devLog 增加各字段计数 |
| **v1.47.2** | 修复两类长内容问题：① `web_crawl`/知识库抓取 PDF 时不再把 `%PDF-1.5`/FlateDecode 原始字节当正文，自动用 pdfjs 提取文本（`via:"pdf"`，扫描件/加密 PDF 返回明确错误）；② Web「长期记忆/用户画像」看不到 QQ 官方 openid 数据：用户列表改为合并 `scopes` 与 KV 实际键（`Yz:agent:mem:*` / `Yz:agent:profile:*`），新增 `/api/recall/users`、`/api/profile/users` |
| **v1.47.1** | 修复 QQ 官方机器人长任务回复失败（`40034005` 被动回复已过期）：事件缺 timestamp 时按首次收到消息时间判断 5 分钟窗口（预留 15s 余量）；客户端在平台仍返回过期错误时自动重发一次主动消息（不带 `msg_id`），文本/markdown/富媒体均覆盖 |
| **v1.47.0** | 移除 ComfyUI 集成：删除 `tools/comfyui/`、`apps/comfyui-draw.js`、`skills/comfyui/` 及 `#画图/#反推` 指令；同步移除 Web 配置中心、锅巴、默认配置、脱敏字段、测试与文档中的 ComfyUI 配置项（不再显示/读取 `agent.comfyui.*`） |
| **v1.46.9** | cuVS GPU 真机落地：新增 `cuvs.algorithm`（默认 `brute_force` GPU 精确检索，`cagra` 可选；`cagra` 单次 k 上限 64）、cuVS 持久化/增删改与 KnowledgeStore 集成真机测试；`cuvs-node` 保持手动安装（不写入默认依赖，避免普通用户下载 1.8GB）；新增 [GPU 向量检索部署文档](deploy/gpu-vector.md)，含 RTX 2080 实测基线与回滚 |
| **v1.46.8** | 向量库新增可选 HNSW（hnswlib-node）与 NVIDIA GPU cuVS/CAGRA（cuvs-node）后端：`auto` 在装了 hnswlib-node 时用 HNSW，GPU 必须显式 `vectorBackend: cuvs` + `vectorGpuConsent: true` 才启用（启动只检测/提示，绝不自动占用 GPU）；ANN 候选统一用 Flat 向量精确重排，索引损坏/换模型自动回退或重建；新增 `#向量库状态` 与 `scripts/vector-benchmark.mjs` 性能自检 |
| **v1.46.7** | 新增插件内嵌本地向量库：知识库改用纯 JS Flat 精确索引（`data/vectors/kb/vectors.bin`，单文件原子落盘 + Top-K 小顶堆），KV 仍是事实源；索引缺失/损坏/换 embedding 模型时自动重建或降级词面检索；新增 `agent.kb.vectorStore` 开关与 `LocalVectorStore` 单测 |
| **v1.46.6** | Stagehand 浏览器自动化 `stagehand__act` 取消单独审批：移除 `meta.alwaysConfirm`，点击/输入/提交作为多步浏览器任务直接执行（仍受 `stagehand.permission`/RBAC 控制，保留同一会话串行）；文档、锅巴与 Web 面板提示同步 |
| **v1.46.5** | `audit/` 移出版本控制（本地保留）并加入 `.gitignore`；README/架构文档移除审计目录链接 |
| **v1.46.4** | 项目地址迁移：GitHub 仓库更新为 `yunhai89/yunzai-agent-plugin`；README clone URL、package homepage/repository/bugs、Enka UA 链接同步 |
| **v1.46.3** | 项目名称去 TRSS：package name/UA/工具作者标识改为 `yunzai-agent-plugin`；README 增加英文定位；仓库 slug/clone URL 仍为 `trss-agent-plugin`，需在 GitHub/Gitee 手动改名后同步 |
| **v1.46.2** | SEO / 品牌标签优化：主标题与 package keywords 不再以 TRSS 为主标签，改为 Yunzai AI Agent Plugin；补充 AI Agent / QQ Bot badges、适用场景与 repository/homepage/bugs 元数据 |
| **v1.46.1** | 文档重构：主 README 仅保留项目介绍、安装与快速排障；能力地图、协议接入、Web 面板、指令、配置、安全、执行面、运维、完整 FAQ、更新日志、鸣谢等拆到 `docs/`，新增文档索引 |
| **v1.46.0** | 指令统一：`#agents帮助/状态/登录/更新/版本/更新日志/重载` 全部改为 `#agent帮助/状态/登录/更新/版本/更新日志/重载`；插件显示名同步为 `agent*`（仓库/配置路径仍为 `agents-plugin`）。旧 `#agents*` 不再匹配，请更新收藏与脚本 |
| **v1.45.14** | 修复 QQ 官方机器人 `get_chat_history` 必然失败（官方 OpenAPI 没有群历史接口）：新增进程内群消息环形缓存（每群 200 条 / 24h，按 message_id 去重），`get_chat_history` 在协议端不支持/返回空/调用失败时自动回退本地缓存；空缓存返回可读 `note` 而不是 error，避免模型无意义重试。开启官方平台「全量消息」可积累更多历史 |
| **v1.45.13** | 修复 Web 配置中心「主人列表」只接受 5-11 位 QQ 号：QQ 官方机器人主人 ID 是 openid（如 `807AC1596B40D96591A5ACBEB3CFFA4D`、`1903797111:807AC…`、`qg_807AC…`），此前输入框直接提示「QQ 号需 5-11 位数字」无法添加。现兼容 QQ 号与官方 openid 三种形态，锅巴/yaml/README 提示同步 |
| **v1.45.12** | 修复 `stagehand__extract/observe/act` 报 `400 MissingSessionID: Request is missing x-opencode-session`：goto 正常但 Stagehand 内部 LLM 请求只带了 `Authorization`，未带主 provider preset 的 UA 与会话头。现透传 `User-Agent` + `x-opencode-session`（值绑定浏览器会话 key），OpenCode Zen/Go 下三个原语恢复可用 |
| **v1.45.11** | 修复 Stagehand 仍探测不到本机 Chromium：Puppeteer v19+ 缓存目录是 `chrome/linux-<ver>/chrome-linux64/chrome`、Playwright 新版是 `chromium-<rev>/chrome-linux64/chrome`，此前只匹配纯数字目录与 `chrome-linux`，导致 v1.45.10 的自动探测在真实机器上全部落空。现兼容新旧布局、支持 `PUPPETEER_CACHE_DIR`/`PLAYWRIGHT_BROWSERS_PATH`、多版本按数字取最新 |
| **v1.45.10** | 修复 `stagehand__goto` 报 `The CHROME_PATH environment variable must be set…`：Stagehand v4 未给 `executablePath` 时只认系统 Chrome。新增本地 Chromium 自动探测（配置 → 环境变量 → **Puppeteer 自带 Chromium** → `~/.cache` 缓存 → 系统路径），找不到时给出安装/配置建议而非 SDK 晦涩报错 |
| **v1.45.9** | 修复 Web 面板登录后所有页面报 `Failed to execute 'fetch' … String contains non ISO-8859-1 code point`：用户把 `#agent登录` 返回的整段内容（含中文）粘进登录框时会原样存进 localStorage 并拼进 `Authorization` 请求头。现统一归一化 token（支持直接粘贴**完整登录链接**、自动抽取 48 位 token、剥离中文/脏字符），历史脏值读取时自愈，非法输入明确提示 |
| **v1.45.8** | 帮助图渲染超时默认改为 **300000ms（5 分钟）**：新增 `agent.render.helpTimeoutMs`，与普通卡片图 `render.timeoutMs`（默认 15s）分开——帮助卡片最长，弱机器/冷缓存首次渲染常超过 15s，此前会直接降级成文本；超时仍按原策略降级并进入冷却 |
| **v1.45.7** | 修复按钮卡片「本人点自己的按钮提示无权限操作」：群聊 `specify_user_ids` 未剥 `<appId>:` 前缀（平台只认原始 openid）；私聊 C2C/频道私信客户端不支持 `type:0` 指定用户按钮 → 自动降级 `type:2`（私聊仅对方一人，安全等价） |
| **v1.45.6** | QQBot 叶子级加固：被动回复严格按 5 分钟窗口（长任务不再用过期 msg_id 白发送失败）；Markdown 回复正确 @ 回复人（`<qqbot-at-user>`，此前被静默丢弃）；API 401 自动刷新 token 重试、start 阶段 token 5xx 退避重试；媒体 >10MB 跳过不读入内存；频道私信 ID/源频道修正；READY 迟到补挂载、断连中断连接等待、`_attachBot` 幂等；网络类 token 失败继续重连（此前一次抖动永久掉线）；回填 bot.fl/gl/gml 并对齐 login/logout 契约 |
| **v1.45.5** | 修复官方机器人下指令文本翻倍：适配器预设了 `data.msg`，而 TRSS `dealEvent` 会把 `message` 里的 text 段再累加一次 → `e.msg` 变成「#设置主人#设置主人」，导致 `^#设置主人$` / `^#agent更新$` 这类精确匹配规则失效（`^#状态` 前缀规则却正常，表现为「有的指令能用有的不能」）。现已不预设 `msg`，交由框架从消息段构建 |
| **v1.45.4** | 修复官方机器人下**云崽框架指令被 AI 抢占**（`@机器人 + #设置主人` 无反应）：新增「指令透传」——以 `#`/`＃`/`/` 等开头且不是本插件触发词的消息 `return false` 交给后续插件处理（`agent.commandPassThrough` 默认开，可关）；面板/锅巴/文档同步 |
| **v1.45.3** | 修复 QQ 群机器人「不管发什么都回复」：开启全量消息权限后 `GROUP_MESSAGE_CREATE`（非 @）也被无条件补 `at` 段 → `e.atBot=true` → `trigger=at` 全量触发。现按事件类型 + `mentions.is_you` 判定，只对真正 @ 回复；按钮点击仍正常触发；非 @ 群消息保留投递供伪人/群世界旁听 |
| **v1.45.2** | 修复 toolEvo seed 全量失败：内置工具 `diagram_render` 的 `sideEffects:['file_write']` 不在枚举内 → 整批内置工具无法入库（埋点/健康检测失效）。现改正为 `write`，并在 seed 入口做副作用归一化（别名纠正 + 未知值剔除告警 + 无版本空壳工具自愈补建） |
| **v1.45.1** | 修复 QQBot 网关无限重连：`intents: 0` 被原样下发（IDENTIFY intents=0 → 平台 4013）现回落为 33554432；4013/4914 按「只降不升」自动降级 intents 重连（耗尽则停止并给出可执行提示）；同一 socket 重复 close 不再双计重连；INVALID_SESSION 不再提前合成 4006（保留真实 close 码用于判断降级）；默认 intents 改为最小可用集（群@+C2C） |
| **v1.45.0** | 首次启动即给 Web 默认访问地址（带 token，持久化 + 启动日志 + `data/web/console-url.txt`）：**没有协议端也能进面板配模型**；面板内一键复制；登录只在「认证失败」时清 token（运行时未就绪不再误报登录失败） |
| **v1.44.1** | 文档重构：项目介绍按最新能力重排（能力地图 / 三协议端接入 / Web 面板 / 完整指令表 / 架构与配置治理 / 运维 FAQ） |
| **v1.44.0** | Web 新增「机器人账号」页：QQBot 账号增删改 / 连接状态 / 排障；账号单一真源（`accounts[]`）；新 API `/api/qqbot*` |
| **v1.43.1** | 对齐 2026 官方文档域名：`api.bot.qq.com` 主用，`bots.qq.com` / `api.sgroup.qq.com` 自动回退 |
| **v1.43.0** | 自实现 QQ 官方机器人适配器：AppID + AppSecret 直连（官网已标 Token 弃用）；网关 IDENTIFY/RESUME/心跳/重连；v2 REST 发消息/富媒体上传；Responsive markdown / keyboard / 被动回复 5 次上限 |
| **v1.42.0** | 适配 QQ 官方机器人协议：Markdown 直发、inline keyboard（`send_keyboard` 工具）、`/uid`、`/groupid`、scope 目录安全化、ID 非数字兼容、主人兜底 |
| **v1.41.0 / v1.41.1** | 配置审计全量修复：保存改差异、默认值版本化、统一归一、回退模型单真源、锅巴覆盖 379 字段（52 分组） |
| **v1.40.x** | 配置互搏修复：温度 null→0、清空基础模型被回填、chatPermission 兜底、media/kb/render 开关真正生效、Stagehand 默认仅主人等 |
| v1.39.x | 伪人模式：角色人设接入人设库、热重载后运行时重建、接话追问识别 |
| v1.38.0 | 群聊最终回复引用触发消息 |
| v1.37.x | Enka 配装分析；视觉模型按注册表跨厂商路由 |
| v1.36.0 | Enka 角色展柜（原神/星铁/绝区零） |
| v1.35.x | GPT-SoVITS 补齐（五家 TTS 服务商） |
| v1.34.x | Command Code 服务商预设；网络 Happy Eyeballs 修复 |
| v1.29.0 | 子代理预算默认 30 分钟 / 200 轮 + 独立配置卡片 |
| v1.28.0 | Web：自绘确认/输入弹窗、配置中心搜索、命中率统计清空 |
| v1.27.0 | 思考能力乐观默认 + 运行时自适应学习 |

> 完整历史见 `#agent更新日志` 或 `git log`。

---
