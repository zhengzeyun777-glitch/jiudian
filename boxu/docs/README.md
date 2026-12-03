# 泊序改造说明

泊序面向酒店业主与高管，使用完整 Hermes Agent 执行分析；驾驶舱的数字直接从配置中的 SQL 计算，不依赖模型猜测。

## 开始使用

开发环境先完成已有依赖安装与 Hermes 安装，再运行：

```sh
npm run boxu:install -- --dry-run
npm run boxu:install
npm run dev
```

在左下角助手切换器选择“澜汐酒店助手”（内部 ID `boxu-demo`），在“连接 → 大脑”配置自己的模型或订阅登录。安装器不复制凭证，安装脚本不直接修改默认助手、不自动切换活动助手。已有单档案网关检测到新增助手时，可能自动启用多档案服务并将默认配置中的 `gateway.multiplex_profiles` 持久化为 true；这是引擎自动迁移，不是安装器写默认文件。进入驾驶舱后可直接查看虚构数据。第一次可问“上周入住率是多少，和前一周比怎么样”。演示截止日为 2026-12-02，上周是 11-23 至 11-29，避免误用今天日期。

只装应用和 Hermes 引擎的 Mac：MCP 仅使用 Hermes 的托管 Python 标准库，无 pip 依赖。源码命令的 Node 来自开发环境；打包后可用应用自带 Node 执行安装器，无需另装 Node：

```sh
ELECTRON_RUN_AS_NODE=1 /Applications/Boxu.app/Contents/MacOS/Boxu /Applications/Boxu.app/Contents/Resources/app.asar/boxu/install.mjs --dry-run
```

去掉 `--dry-run` 才正式安装。Hermes CLI 不在 PATH 时，`BOXU_HERMES` 指定已安装的 CLI 绝对路径。此打包入口尚需 unsigned app 验证，不作为已验收发行承诺。

## 改动边界

新增内容集中在 `boxu/`：品牌 JSON、单色图标、OFL 字体、deck 主题、驾驶舱、酒店数据适配器、安装器、测试与文档。上游只接入启动标识、升级开关、统计开关、主题/字体注册、导航、i18n、酒店数据 IPC 与现有语音/会话回调；原有 Agent 工具和页面保留。

`brand.json` 是产品名、显示名、应用标识、图标路径、关于页与更新源的来源。`electron-builder.cjs` 继承上游平台打包规则后覆盖品牌。基础 YAML 的旧 Linux 标识为保持上游测试/平台脚本约定而保留，本产品 macOS 构建使用覆盖配置。LICENSE 不变；ATTRIBUTION.md 保留 MIT 归属。

桌面启动在 installer 模块读取设置前选择既有 `hermes-desktop` / `HermesOne` / `Hermes One` 用户目录；不搬运或重建 Chromium 数据。显式 `HERMES_DESKTOP_USER_DATA_DIR` 优先，测试实例与用户目录隔离。`~/.hermes` 仍是引擎目录。旧主题、字体、语言和圆角设置继续生效；新安装默认 deck/Plex，主题其他选项保留。

品牌统计开关为 false，即使旧 consent/build endpoint 存在也不发事件。更新源为空时不启动自动更新，也不提供上游 feed；引擎手动更新与模型订阅功能保留。

驾驶舱复用原对话与输入节点，在原地流式显示回复；切换对话页沿用同一 run、消息和草稿。审批卡通过 React portal 复用原 ApprovalCard 与原 request owner/响应回调。主动汇报按当前助手所属邮箱任务采集已完成报告，保留时间和未读状态；打开报告仅将最后结论作为不可信引用带入普通续聊，不带原始来信或工具历史。

## 安装器与数据安全

`npm run boxu:install -- --root /绝对路径 --dry-run` 可验证独立根目录。默认根目录 `~/.hermes`，只管理 `profiles/boxu-demo` 中 manifest 列出的文件。第一次记录“原先不存在”的备份；升级前备份旧生成文件，随后原子替换。重复安装内容相同则不写入。任一生成文件被用户或引擎改动会拒绝覆盖，保留现场；不要删 manifest 绕过保护。

`npm run boxu:install -- --uninstall --dry-run` 预览卸载；去掉 dry-run 只删未变更的安装器自有文件，保留新增凭证、会话、运行时文件和备份。若已改动配置则先由使用者保存/合并后另选安装根，不支持强制覆盖。

MCP 只在演示助手注册。SQLite URI mode=ro、query_only、authorizer 白名单、禁扩展共同保护；单语句、最多 200 行、默认 1500ms、1MiB 结果，路径不来自工具参数。通用 terminal 等完整工具仍有原权限，故这不是整个 Agent 的沙箱；规矩要求不得绕过只读源，正式交付还应以 OS 用户权限保护数据库。

## 合并上游更新

先保留独立工作区并记录上游 commit，再逐块审查 `git diff 431529c5 --` 与新增 boxu/、lat.md/boxu.md。优先解决启动顺序、IPC preload 类型、导航所有权、语音取消/连接 revision、配置写入的冲突。不要直接采用上游 release feed、统计或推广入口。运行 typecheck/lint/test/test:boxu/build/lat check，复核默认助手未变、酒店数据原始日报对账、两个尺寸及中英文，再按另行授权决定提交或发行。

更多见 [上门适配](ADAPTATION.md)、[两台 Mac 与语音](DEPLOYMENT.md)、[设计约定](DESIGN.md)。

邮箱主动汇报的配置、成本门控与权限边界见 [MAIL.md](MAIL.md)。
