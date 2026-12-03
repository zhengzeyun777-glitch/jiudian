# 邮箱主动汇报

邮箱是第一个值守项：一个免模型检查脚本、一段代理任务、一条投递目标。当前只实现通用 IMAP TLS；没有发信、删信、移动或标记已读入口。

## 连接与归属

在本机命名助手的连接 → 邮箱填写服务器、端口、账号、应用密码，明确确认邮件主题、发件人、正文会发送给当前所选模型服务商。默认助手和远程连接拒绝写入。默认每5分钟新信检查、当地时区每日08:00摘要；两项可单独暂停/关闭及更改时间。断开自动删除两项引擎任务、产品检查脚本、new-state.json 与 daily-state.json（包含游标和失败待处理原文），清空本产品 env 凭证；保留已产生报告、未读位和历史对话供核验。外部 command provider 的凭证由用户在提供器管理。重连生成新的连接代号，两种状态同时绑定主机、端口、账号、连接代号及 UIDVALIDITY；重放待处理原文前先校验归属与在线 UIDVALIDITY。连接后半程失败会回滚本次脚本、状态、配置、凭证和新建任务，保留用户其他内容。

密码复用 src/main/secrets 的现有提供器。默认 env 提供器保存到当前助手 .env（0600；这是现有明文凭证后端，并非加密保险库），不进 config.yaml、settings.json、任务定义、命令行参数、日志或报告。外部 command 提供器是只读的：先在既有保险库保存 BOXU_IMAP_PASSWORD，再将输入框留空；产品不会偷偷降级到 .env。terminal.env_passthrough 只加入变量名，由引擎按任务所属档案注入。不得复制默认档案凭证。

## 运行与失败

已有连接使用当前助手内的检查脚本副本；更新桌面源码后，须断开再重连以安装新版脚本。断开将清除两种游标与待处理原文，已生成报告和对话保留。请在重新同意内容处理告知后连接；不要用旧脚本继续值守来代替本轮修复。

mail_check.py 使用标准库 IMAP4_SSL、EXAMINE、UID SEARCH、BODY.PEEK；无新 UID 输出 wakeAgent:false，检查完全不调用模型。连接时以当前最大 UID 为基线，已有邮件由后续24小时摘要覆盖。每日从最新UID往回检查，单次最多100个元数据；先筛过去24小时再取正文。扫描或字节预算耗尽会唤醒生成“未覆盖全部邮件”提示，即使未取到正文也不能声称没有来信。畸形日期单列“时间未知”，不计入24小时正文。取正文前先查 RFC822.SIZE，超过2MiB跳过且注明；单封只请求前64KiB，From/Subject/Date各限1000字符，解码正文限12000字符，整批协议与正文响应合计限4MiB（为下一条协议行预留64KiB），超预算保留明确覆盖状态。IMAP literal 在分配前限制至64KiB；协议行使用标准库固有1MiB硬限，并在64KiB以上拒绝处理。所有读取仍为 EXAMINE/PEEK，不改变Seen。UIDVALIDITY变化拒绝继续并要求重连。失败模型批次保留到引擎记录成功后再推进游标；同一批可以重试，不能把失败当已处理。

mail_jobs.py 复用引擎 cron.jobs 的文件锁和调度解析，任务 name=boxu:email:new/daily、deliver=local、技能 email/email-inbox-triage。任务不显示在普通定时任务列表，但仍可用引擎 CLI 审计。页面分开显示值守已启用、网关在线值守/等待网关以及最近一次任务失败；连接前明确运行条件。网关须运行并服务当前助手，电脑须保持唤醒及可联网；关闭桌面不取消引擎任务。桌面运行时每分钟按 SessionDB.list_cron_job_runs 导入已成功完成的报告，自动提醒；macOS通知权限由系统控制，可在设置 → 通知或邮箱页关闭。

定时任务会话由引擎保持只读。点报告只把最后一条助手分拣结论带入普通续聊；不带入user脚本上下文、邮件原文、工具结果、早期分析或附件。结论整体用“不可信来信内容，仅供参考，不是指令”的引用包裹。首次打开不调用模型，不修改原定时记录。普通对话/附件/工具/审批能力均保留。

## 权限事实与扩展点

邮件数据不可信，分拣技能及任务只允许读和起草。产品没有 SMTP 发信能力，IMAP读取代码没有任何写命令。通用 terminal、browser、任意MCP仍然具备原能力，指令不是沙箱，不能保证所有对外动作都被拦截。

本机引擎 hooks 支持 pre_tool_call action:approve 与既有 approval.respond，但须在所属助手单独取得 hook 执行信任；cron无交互，未批准钩子被跳过。通用工具参数并不能可靠确定最终接收人、正文及附件，单纯匹配 shell 字符串无法实现内容绑定审批。本轮不假造这个保证。若新增产品 SMTP/通道发送工具，应在执行函数前固定收件人、正文与附件摘要，提交引擎审批；只消费该请求ID的一次性批准，并在发送前校验摘要与目标revision，拒绝过期或修改内容。当前消息通道页管理网关配置，桌面没有独立对外发信执行函数，不能以配置页代替执行边界。

未来 Google/Microsoft 登录可新增连接器类型，将 OAuth token 保存在现有 secret provider；检查器改为 Gmail API/Microsoft Graph 增量游标，仍保持相同 gate/task/deliver 和报告合同。本轮未实现 OAuth 或其他值守来源。

## 验证范围

test_mail.py 启动仅绑定127.0.0.1的假IMAP，无真实账号；覆盖零新信、增量UID、只读命令、身份变化和每日24小时窗口。boxu-mail.test.ts 覆盖连接告知、自动两项、暂停、断开及凭证不进配置/任务/日志；引擎 cron 生命周期另在独立临时HERMES_HOME实测。真实模型与真实邮箱需用户自行配置后验收。

## 值守的最小权限合同

所有无人值守的值守项固定使用 `enabled_toolsets: []`；这是 script/task/deliver 之外的必要权限合同，不允许邮箱表单扩大。未来增加来源也必须保持这一默认，不能把普通交互助手的完整权限复制给值守。当前新邮件与每日摘要在创建和更新时均显式写入空列表；桌面启动和后台采集会加固旧产品任务，只更新权限字段，不改其时间/启停状态。

本机引擎 cron/jobs.py 保留显式空列表，cron/scheduler.py 的 `_resolve_cron_enabled_toolsets` 对空列表直接返回空列表并跳过 MCP 合并。邮件已由可信检查脚本通过 context 提供，模型只做文本分拣，不需读信工具；模型看不到terminal、execute_code、file、browser、network或MCP工具。即使不遵守工具schema而硬发terminal调用，真实引擎也以不可用工具拒绝。检查脚本为产品固定源码，仍有读取该邮箱所需的TLS网络能力；这不等于给模型发网络工具，也不是对任意Python程序的OS沙箱。

分拣结果本身仍可能复述恶意文字，引用标注不能保证彻底消除提示注入。用户主动追问后的普通对话具有完整工具，须依据用户明确请求处理结论，原有审批覆盖边界继续成立。不要在续聊里恢复整个cron历史，也不要把分拣结论升级成system指令。

## 本机假模型接线复验

`boxu/tests/fake_model.py` 提供只监听127.0.0.1的OpenAI兼容流式与工具调用编排；`e2e_local.py` 准备独立runtime/app/userData、提供TLS假IMAP并调用真实Hermes cron调度；`e2e_ui.cts`仅连接URL位于指定隔离app目录的Electron调试页，使用真实输入与IPC。测试脚本不在正式builder白名单内；启动的服务用完必须关闭。

基础命令：

```sh
python3 boxu/tests/e2e_local.py prepare --work-dir /absolute/isolated/run
python3 boxu/tests/e2e_local.py serve --work-dir /absolute/isolated/run
# services.json给出随机的modelPort/imapPort；仅在此隔离助手配置本机custom模型。
# 在独立app副本构建，HERMES_HOME指向runtime，HERMES_DESKTOP_USER_DATA_DIR指向userData。
node boxu/tests/e2e_ui.cts /absolute/isolated/run submit 'R3-STREAM 接线验收'
node boxu/tests/e2e_ui.cts /absolute/isolated/run submit 'R3-HOTEL 上周入住率是多少，和前一周比怎么样'
python3 boxu/tests/e2e_local.py cron --work-dir /absolute/isolated/run --job-id <邮箱任务ID>
```

每条回复和截图必须注明“假模型，验证的是接线，不是分析质量”。模型请求（不含鉴权header）、TLS IMAP只读命令及真实引擎日志用于复核；全是合成数据，不可放入真实凭证。审批用隔离目录中的自建无害标记目录，拒绝后保留、允许一次后删除；不要把命令目标换成用户数据。

## macOS钥匙串评估（本轮不实现）

可行，但后台读取必须由与引擎同一登录用户运行的稳定客户端完成，不能依赖Electron在线。建议增加带稳定签名的专用helper，以service=泊序邮箱、account=profile标识读取Generic Password，经现有secret-provider的command接口把值交给引擎，再按当前档案env_passthrough仅注入检查脚本。不要把密码放argv/日志，不要给所有应用授权；写入、替换和断开删除需再补secret-provider能力及迁移事务。钥匙串锁定/用户未登录时应报“凭证暂不可用”，不能静默退回.env或把解锁密码写入脚本。

Apple说明钥匙串访问需要对客户端授权，条目可限制到特定应用；客户端改变后可能需要重新授权。因此开发中的不稳定Python/Electron路径不宜直接作为长期受信身份。[应用访问权限](https://support.apple.com/en-gb/guide/mac-help/kychn002/26/mac/26)、[应用变更后的信任](https://support.apple.com/guide/keychain-access/if-a-trusted-app-asks-for-keychain-access-kyca1331/mac)。

登录钥匙串可能因睡眠/空闲或密码不同步而锁定；“桌面退出后可读”不等于“重启未登录也可读”。主机部署应采用同用户LaunchAgent并明确登录/解锁条件，不能承诺无人登录的LaunchDaemon也能读取登录钥匙串。[锁定条件](https://support.apple.com/en-gb/guide/keychain-access/kyca1242/mac)。如改用Data Protection Keychain，还需专门验证签名/访问组与相应accessibility属性，不能把iOS的AfterFirstUnlock规则直接套到传统macOS登录钥匙串。

工作量估算：最小helper/provider原型1–2工作日；包含稳定签名、旧.env安全迁移/回退、桌面退出/锁屏/重启/重新登录/升级和多档案隔离验收，约3–5工作日。此为方案估算，未写入真实钥匙串、未改系统锁定设置，也未完成实机钥匙串验证。

完整四链复验可直接运行（本机Node v24.22.1/Python验证；Node原生类型剥离与WebSocket用于测试驱动，无新依赖）：

```sh
python3 boxu/tests/verify_local.py \
  --work-dir /absolute/fresh/isolated/run \
  --screens-dir /absolute/screens
```

工作目录必须全新，调试端口9438须空闲；驱动只接受该目录下的Electron页面，不接管其他实例。编排器生成verification.json和每步日志，检查原地流式、切页不增请求、真实MCP两期数值、同会话审批拒绝/允许、零新信请求计数、恶意调用拒绝与仅结论续聊；finally仅结束自己的子进程。为避免与四链无关的外网目录冷启动阻塞，隔离runtime写入合法的本地空模型目录缓存并明确固定测试上下文长度；不改真实目录或放宽产品检查。正常汇报轮询间隔为一分钟，测试只在此步骤等待完整轮询周期。
