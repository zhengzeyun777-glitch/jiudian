# 泊序 (Boxu)

让酒店经营，清晰有序。

[English / 中英对照](README.md)

泊序是给酒店业主和高管使用的**本地桌面经营助手**。它在 MIT 许可的 [hermes-desktop](https://github.com/fathah/hermes-desktop) 与 [Hermes Agent](https://github.com/NousResearch/hermes-agent) 之上产品化：保留完整助手的对话、工具和模型连接，并加上酒店驾驶舱与只读经营数据。

本仓库与 Nous Research、以及任何酒店品牌，没有隶属关系。桌面许可见 [LICENSE](LICENSE)，归属说明见 [ATTRIBUTION.md](ATTRIBUTION.md)。

`README.ja-JP.md` 与 `README.es-LATAM.md` 仍是上游 hermes-desktop 的译文，不描述泊序。

## 驾驶舱与数据

驾驶舱上的经营数字由本机配置里的 SQL 直接计算。模型负责查找数据并回答问题，不负责生成首页数字。缺数或分母为零时，指标保持空值并给出原因。未连接酒店数据时，驾驶舱不显示占位数字。

酒店数据合同当前只支持**本机 SQLite**。一份受信配置描述一家门店：时区、币种、表和字段说明、4 到 6 个指标、营业日截止日，以及已知缺口。远程或 SSH 连接下，酒店数据页和驾驶舱不会改读这台电脑上的库。PostgreSQL 和远程指标接口尚未实现。

示例配置定义的五个指标是：入住率、平均房价、每间可售房收入（RevPAR）、客房收入、直销间夜占比。正式门店使用自己的 SQL 和口径。周、月先合计分子和分母，再计算比率。

只读工具注册在对应的酒店助手上，使用 Hermes 自带的 Python 标准库，没有额外的 pip 依赖。工具为 `get_context`、`list_tables`、`describe_table`、`query`、`get_metric`。数据库以只读 URI 打开，并启用 `query_only` 与 authorizer。查询限于单条语句，行数和超时来自配置（示例为 200 行、1500 毫秒），结果不超过 1 MiB。这条边界只管酒店数据工具。终端、浏览器和其他上游工具仍保留原来的权限，人设要求不能代替操作系统权限。

## 邮箱、语音和其余界面

邮箱值守是可选项，只在本机的命名助手上配置。它通过 IMAP TLS 只读检查收件箱：默认每 5 分钟查看新邮件，并在当地时区每天 08:00 汇总过去 24 小时。检查本身不调用模型；有新内容时才唤醒助手分拣。产品没有发信、删信、移动或标记已读。无人值守任务的工具集为空。打开一条汇报时，只有最后一条助手结论会进入普通对话，并标明为不可信引用。

邮箱应用密码写入当前助手已有的密钥提供器，不写入配置、任务或日志。默认的 env 提供器把密码放在权限为 `0600` 的明文文件中。连接前需要明确同意：邮件主题、发件人和正文会发给当前所选的模型服务。

语音沿用桌面原有的录音听写。演示助手的语音转写提供者为 `local`，macOS 朗读使用系统 `say` / `afconvert`，不为此单独要求订阅。选择其他朗读服务时，由使用者自行提供密钥。边听边打断的实时双向语音尚未实现。

侧栏固定入口是驾驶舱、对话、助手、定时任务和连接。连接里有模型（英文界面为 Brain）、消息通道、酒店数据和邮箱。工具、技能、记忆、看板、发现、工作区，以及英文标签为 World 的地图，收在「高级」中。会话、技能、记忆、定时任务、消息网关等上游能力仍然保留。

模型由使用者在「连接 → 模型」自行配置或登录。安装器不复制凭证，也不代为提供模型。

## 虚构演示数据

仓库中的示例店是虚构的**澜汐示范酒店**（`hotel.id` 为 `fictional-lanxi`，`demo: true`）。安装器创建的助手显示名为「澜汐酒店助手」，内部 ID 是 `boxu-demo`。数据由固定种子生成，共 180 个虚构营业日（自 2026-06-06 起，配置截止日为 2026-12-02），不含客人姓名、电话或房号。表包括可售房、分渠道间夜与房费、部门人工、虚构评价、虚构客诉和虚构竞品挂牌价。

示例配置写明：这些数字未含税费、佣金、取消、餐饮和预算，演示用的匿名分组也不能当作真实复购率。演示数据只用于本地查看和对账测试，不能用于真实经营决策。

安装器只管理 `boxu-demo` 清单中的文件。真实门店需要单独的助手、去身份化导出、字段字典和对账。适配步骤见 [boxu/docs/ADAPTATION.md](boxu/docs/ADAPTATION.md)。

## 从源码运行

需要 Node.js 与 npm。`npm run boxu:install` 调用本机的 `hermes` 命令；命令不在 `PATH` 上时，用 `BOXU_HERMES` 指向已安装 CLI 的绝对路径。它使用该 Hermes 的 Python 写入演示助手。引擎目录是 `~/.hermes`。

还没有 Hermes 时，先完成 Hermes Agent 安装，再运行下面的泊序安装命令。桌面首次安装会执行已校验的 Hermes Agent 安装脚本（`--skip-setup`），由该脚本解析 Git、uv 和 Python。已安装的引擎保留自己的许可，本应用不对其改名或再许可。

```sh
npm install
npm run boxu:install -- --dry-run
npm run boxu:install
npm run dev
```

然后在左下角助手切换器选择「澜汐酒店助手」，再到「连接 → 模型」配置模型。安装器不切换默认助手，也不写入凭证。若本机已经有单档案网关在运行，引擎可能自行打开多档案并写回默认配置里的 `gateway.multiplex_profiles`；那是引擎行为，不是安装器改默认文件。

`npm run boxu:install` 默认只触及 `~/.hermes/profiles/boxu-demo` 中清单列出的文件。内容相同则不再写入。生成文件一旦被使用者或引擎改动，安装器拒绝覆盖。卸载前可先预览：

```sh
npm run boxu:install -- --uninstall --dry-run
```

去掉 `--dry-run` 后，卸载只删除未改动的、由安装器拥有的文件，并保留凭证、会话和运行时文件。

源码清单里的 npm 包名仍是上游的 `hermes-desktop`。面向使用者的产品名、应用标识 `com.boxu.desktop`、图标和关于页文案来自 [boxu/brand.json](boxu/brand.json)。中文显示名为泊序，英文显示名为 Boxu。

`updateSource` 为空，因此不会自动检查更新，也不会指向 hermes-desktop 的发布源。使用统计在品牌配置中关闭。文档中的已打包 Mac 启动方式尚未完成未签名应用验证，不能当作已经验收的发行版本。打包脚本继承上游 electron-builder，并由 [boxu/electron-builder.cjs](boxu/electron-builder.cjs) 覆盖产品名：

```sh
npm run build:mac
npm run build:win
npm run build:linux
npm run build:rpm
```

检查：

```sh
npm run lint
npm run typecheck
npm test
npm run test:boxu
```

## 技术栈

版本以本仓库 [package.json](package.json) 中的依赖范围为准。

| 部分 | 在本仓库中的角色 |
| --- | --- |
| Electron 44、electron-vite 5、Vite 7 | 桌面外壳与开发/构建 |
| React 19、TypeScript 5.9、Tailwind CSS 4 | 界面 |
| better-sqlite3 | 桌面本地存储；酒店快照是独立的 SQLite 文件 |
| Hermes 托管 Python 标准库 | 酒店只读工具与数据说明书 |
| i18next、Vitest | 界面文案与测试 |

默认主题为 `deck`。数字使用随包的 IBM Plex Sans，等宽场景使用 B612 Mono。两套字体均为 SIL Open Font License，许可文本在 `boxu/assets/fonts/`。桌面会沿用已经存在的 `hermes-desktop`、`HermesOne` 或 `Hermes One` 用户目录，不复制 Chromium 数据。显式设置 `HERMES_DESKTOP_USER_DATA_DIR` 时以该目录为准。

## 文档

- [boxu/docs/README.md](boxu/docs/README.md) — 改造边界与安装器
- [boxu/docs/ADAPTATION.md](boxu/docs/ADAPTATION.md) — 上门适配与对账
- [boxu/docs/DEPLOYMENT.md](boxu/docs/DEPLOYMENT.md) — 当前单机范围；两台 Mac 的分布式连接尚未实现
- [boxu/docs/DESIGN.md](boxu/docs/DESIGN.md) — 驾驶舱视觉约定
- [boxu/docs/MAIL.md](boxu/docs/MAIL.md) — 邮箱值守的权限与失败处理
- [boxu/docs/example.hotel.json](boxu/docs/example.hotel.json) — 虚构示例配置

## 归属与许可

泊序基于 **hermes-desktop**（版权 fathah 及其贡献者，MIT）和 **Hermes Agent**（版权其各自贡献者，MIT）。本仓库的 [LICENSE](LICENSE) 保留原桌面许可。安装到 `~/.hermes` 的 Hermes Agent 在引擎目录保留自己的许可。

- hermes-desktop：https://github.com/fathah/hermes-desktop
- Hermes Agent：https://github.com/NousResearch/hermes-agent

泊序新增的品牌、驾驶舱、酒店数据合同、演示安装器和邮箱值守，不表示与 Nous Research 或任何酒店品牌有关联。
