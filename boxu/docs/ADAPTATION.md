# 上门数据适配与对账

每家门店交付一份独立配置及只读 SQLite 快照；业务分析由通用助手选择工具完成，不在界面写死分析结论。

## 从导出到可用

1. 与酒店确认营业日、时区、币种、房态维修口径、入住间夜、净/毛收入、渠道代码和截止日；取得授权的去身份化导出。评论正文须去姓名、电话、房号等信息，回头客用不可逆匿名标识，绝不交付原始身份映射。
2. 保留原始日报副本用于签认。在隔离目录制作 SQLite 业务快照；不要让本工具直接写 PMS。以日期与渠道/部门等自然键去重，检查连续性、缺失值、负数与取消单。
3. 复制 `example.hotel.json`，修改 hotel、source.path/cutoff、tables/fields 及 metrics SQL。数据库路径相对配置位置解析；不要把密钥写入配置。当前仅支持 sqlite，PG/远程分支未实现。
4. 用 Hermes 托管 Python 实例化 `HotelData` 并生成 `handbook()`，检查 `snapshot()`；错误必须修复后交付。正式运行时把配置/只读快照部署到独立助手的 boxu-data 下；只在该助手注册 MCP，生成 DATA.md；SOUL 必须要求每次使用 get_context 读取当前截止日和口径，勿嵌入静态说明书。保持原人设规矩，勿覆盖其他助手。
5. 在“连接 → 酒店数据”核对表与字段，再用真实模型问一个可独立复算的问题，检查工具调用及日期。未接入不显示假数字，缺失/零分母显示 —。

## 配置字段

| 字段 | 规则与含义 |
| --- | --- |
| hotel.id/name/timezone/currency | 非空字符串；timezone 为 IANA 时区，demo 可选布尔值，用于演示标记 |
| source.type | 当前只能 sqlite |
| source.path | 数据库相对/绝对路径，仅本机受信配置可写 |
| source.cutoff | ISO 营业日期，决定首页日指标与上周解释 |
| source.maxRows | 整数 1..1000，示例 200，超出报错，不静默截断 |
| source.timeoutMs | 整数 1..10000，示例 1500，SQLite VM 进度中断 |
| tables | 非空；表名唯一 SQL identifier、description、fields 字典，启动校验列存在 |
| metrics | 4..6 项；唯一 name、label.en/zh-CN、unit、非空 sql、decimals 0..2、comparison=previous_period |
| knownGaps | 字符串数组；不可用税费/佣金等写清，不当作零 |

SQL 使用包含边界的 `:start` / `:end`，必须返回一个有限数字或 NULL。驾驶舱显示 cutoff 当日与七天前同日；工具默认比较为紧邻同长度周期。连接层禁止写、ATTACH、PRAGMA 修改、扩展及未允许函数。任意日期跨度可聚合，同一条查询受界限约束。

## 对账方法

选酒店已签字的一个营业日和一完整周，先从原始导出逐行独立累计，不使用被测 SQL 生成预期：

- 可售房累计为每日可售房求和，不能按渠道重复计算；间夜累计为各渠道售出间夜求和。
- 入住率 = 间夜 / 可售房 × 100%；ADR = 房费 / 间夜；RevPAR = 房费 / 可售房；直销占比 = 直销间夜 / 全渠道间夜 × 100%。周/月必须先合计分子分母，不能平均每日百分比。
- 收入金额按源精度对账，界面舍入仅用于展示。维修停房是否扣除、税费/佣金、取消与退款、跨日订单逐项列差额；达成书面口径后再上线。
- 评价、投诉、竞品价格按抽样原始行核对分类和截止日，避免把演示匿名组当真实复购率。

固定种子演示在 2026-11-23..29 的独立原始行预期：826 可售房、608 间夜、收入 258888.14、入住率 73.607748184%、ADR 425.802861842、RevPAR 313.423898305、直销占比 26.809210526%。测试覆盖缺数据、配置错误、只读、单语句、扩展、ATTACH、行数及超时。

## 换店注意

演示安装器专管 boxu-demo，不是多门店迁移器。真实店另建独立助手，由上门工程师适配配置、源数据与 SOUL/MCP 注册，不复制 auth。将 DB 文件设为经营助手 OS 用户只读，交付源码、字段字典、对账签认、许可和卸载范围。数据刷新后更新 source.cutoff 和 completeness 到齐合同，运行下列刷新命令；人设仅引用实时工具，无需写死日期。再做一个周期独立对账。


## 数据到齐合同与刷新

`completeness` 以表为键，指定 `dateColumn`，可附 `dimension` 与完整 `expected` 集合。每项指标的 `requires` 明确依赖哪些到齐规则。缺任意营业日或必需渠道，该指标返回 NULL 与 reason；比较期和走势点同样校验。空表、缺日或缺渠道不能显示已就绪。停业日须显式写 inventory.available_rooms=0，并为全部预期渠道写 room_nights=0、room_revenue=0；渠道零销量同样必须有零行，不能用缺行表达。记录齐全但分母为零时仍为 ready，相关指标保持 NULL 并说明“当日无可售房”或“当期无售出间夜”，不能称作数据未到齐。不要把不完整源的数据当零，也不要从已到齐的部分推算总数。

`accounting.revenueUnit` 与 `accounting.revenueBasis` 指定收入单位和扣费口径；说明书从此读取，不假定人民币或毛收入。例子见 example.hotel.json。

刷新命令（使用 Hermes 托管 Python）：

```sh
<hermes-python> -I <profile>/boxu-data/hotel.py --config <profile>/boxu-data/hotel.json --refresh
```

该命令校验配置、必需表的最新日期与 cutoff、指标当前日/比较日/走势到齐、人设的实时 get_context 规则，然后重生成并读回 DATA.md。MCP 每次工具调用重新读配置，`get_context` 是当前口径的权威入口。旧演示档案需先迁移 example.hotel.json 的 completeness/accounting/requires 字段及新适配器；安装器发现用户修改时会拒绝覆盖，请在新独立助手迁移并保留旧数据，不强制修复既有人设或用户模型配置。
