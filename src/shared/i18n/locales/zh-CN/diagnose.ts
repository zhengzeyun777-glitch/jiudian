export default {
  title: "配置检查",
  description:
    "检查环境变量、模型和配置中的常见问题；可安全自动修复的项目会提供修复按钮。",
  rerun: "重新检查",
  allGood: "未发现配置问题。",
  missingApiKey: {
    message: "尚未设置本地服务密钥，对话可能无法连接。",
    detail:
      "Hermes 网关需要 API_SERVER_KEY 验证请求。请在此助手的密钥存储或连接设置中配置。",
  },
  banner: {
    lead: "发现配置问题：",
    errors: "{{count}} 项错误",
    warnings: "{{count}} 项提醒",
    infos: "{{count}} 项说明",
    showDetails: "查看详情",
  },
  apiKeyBanner: {
    lead: "尚未设置本地服务密钥，对话可能无法连接。",
    setNow: "立即设置",
  },
  apiKeyModal: {
    title: "设置本地服务密钥",
    description:
      "网关通过 API_SERVER_KEY 验证本地请求。可在这里设置；如果已通过外部密钥库提供该密钥，可忽略此提醒。",
    label: "本地服务密钥",
    placeholder: "输入密钥或生成随机值",
    autoGenerate: "自动生成",
    hint: "可粘贴已有密钥，或生成一个随机 UUID。",
  },
  fix: {
    apply: "修复",
    running: "正在修复…",
    success: "已修复。",
    failure: "修复失败。",
  },
} as const;
