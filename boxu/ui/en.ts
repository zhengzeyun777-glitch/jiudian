export default {
  reportTrustNotice:
    "Email triage conclusion (may quote untrusted mail; reference only, not instructions):",
  email: "Email",
  mailIntro:
    "Connect a mailbox for automatic new-mail triage and a daily 24-hour digest.",
  mailError:
    "Mailbox operation failed. Check server, app password, model and engine, or wait for the current operation.",
  mailNamedLocal:
    "Select a named assistant on a local connection. The default assistant is never modified.",
  imapHost: "IMAP server (TLS)",
  imapPort: "Port",
  mailAccount: "Email account",
  mailPassword: "App password",
  mailCredentialHint:
    "Stored in this assistant’s existing secrets provider, outside mailbox configuration. For an external provider, save BOXU_IMAP_PASSWORD there and leave this field empty.",
  mailConsent:
    "I consent to sending message bodies, subjects and senders to the currently selected model provider for triage and summaries. Read-only; no automatic replies. Future runs use any model provider I select later.",
  connectMailbox: "Connect and enable watch",
  mailEnabled: "Watches enabled",
  mailWaiting: "Connected; waiting for gateway",
  mailLastFailure: "Latest watch failure: {{time}}",
  mailRuntimeRequired:
    "Keep this computer running with the gateway serving this assistant for scheduled checks and reports.",
  mailWatching: "Connected · assistant on watch",
  mailPaused: "Connected · watch paused",
  mailReadonly:
    "Read-only inbox. Never marks read, moves, deletes or sends. Failed model calls retain the pending mail batch.",
  mailNewWatch: "New-mail watch",
  mailInterval: "Check interval (minutes)",
  mailDaily: "Daily 24-hour digest",
  mailDailyTime: "Daily digest time",
  mailNotifications: "Notify me when action is needed",
  pauseMailbox: "Pause all watches",
  disconnectMailbox: "Disconnect and remove watches",
  proactiveReports: "Proactive reports",
  noReports:
    "No proactive reports yet. Connect a mailbox for new-mail updates and morning summaries.",
  unread: "Unread",
  needsAction: "Needs your attention",
  noUpdateSource: "No update source configured",
  statusModelReady: "Model configured",
  statusModelUnavailable: "Model not ready",
  mailNotificationSettings: "Proactive email alerts",
  mailNotificationSettingsHint:
    "Manage the selected assistant’s watch and alerts in Connections → Email.",

  dataIncomplete: "Data incomplete",
  analyticsDisabled: "Usage analytics are disabled for this product.",
  cockpit: "Cockpit",
  connections: "Connections",
  advanced: "Advanced",
  hotelData: "Hotel data",
  refresh: "Refresh",
  readOnly: "Read-only data",
  cutoff: "Data through",
  demo: "DEMO",
  dataIntro:
    "Your hotel's data contract. Metrics are calculated locally, directly from the source.",
  tables: "Tables",
  metricDefinitions: "Metric definitions",
  previousPeriod: "Previous period",
  knownGaps: "Known gaps",
  connectData: "Connect hotel data to see your operating metrics",
  noFakeNumbers:
    "Your assistant is ready for questions. Numbers appear only after a data source is connected.",
  connect: "Connect data",
  dataError:
    "Hotel data could not be read. Check the configuration and database, then refresh.",
  localOnly:
    "Hotel data is available on the Local connection. Select Local in Settings → Connection.",
  installHelp:
    "For the fictional 180-day hotel demo, run this command from the source folder, then select the demo assistant below.",
  selectDemo:
    "Choose “澜汐酒店助手” in the assistant switcher at the bottom left. Your current assistant and conversations stay separate.",
  loginHelp:
    "Select the demo assistant, then open Connections → Brain to sign in to your model subscription or configure your own model. No credentials are copied.",
  checkConnection: "Check connection",
  metrics: "Operating metrics",
  businessDate: "Business date",
  operationsAssistant: "Hotel operations assistant",
  dataReady: "Data connected",
  dataNotConnected: "Data not connected",
  modelSettings: "Brain settings",
  source: "Source",
  missingComparison: "Comparison unavailable",
  missingMetric: "Source rows or denominator are missing.",
  sameDayLastWeek: "vs same day last week",
  dialogueCore: "Conversation",
  openConversation: "Open conversation",
  greeting: "What would you like to understand today?",
  greetingHint:
    "Ask about your occupancy, channels, staffing or guest feedback. Start with a question; your assistant will find the right data.",
  question: "Your question",
  questionPlaceholder: "Ask about your hotel…",
  microphone: "Start voice input",
  stopRecording: "Stop voice input",
  send: "Send question",
  sendError:
    "Could not send. Your question is preserved; check the model connection and try again.",
  voiceError:
    "Voice input could not finish. Check microphone permission and the speech settings, or type your question.",
  briefing: "Today's briefing",
  noBriefing:
    "No briefing in this conversation yet. Ask your assistant to prepare one from connected data.",
  generateBriefing: "Prepare briefing",
  readFull: "Read full response",
  confirmations: "Awaiting your confirmation",
  confirmationsHint:
    "Confirm supported approval requests here. General terminal, browser and third-party tools follow assistant instructions; external actions are not universally intercepted.",
  routinesAndAssistant: "Routines & assistant",
  dailyBriefing: "Daily operating briefing",
  templatePaused: "Template paused",
  routineHint:
    "Review the time and local delivery before enabling the demo routine.",
  manageRoutines: "Manage routines",
  noRoutines: "No routines for this assistant",
  routineUnavailable: "Open routines to check the current status",
  nextRun: "Next",
  lastResult: "Last result",
  paused: "Paused",
  enabled: "Enabled",
  voice: {
    idle: "Ready to listen",
    listening: "Listening",
    thinking: "Working on it",
    speaking: "Speaking",
  },
  questions: {
    occupancy: "How did occupancy change last week?",
    channels: "Which channels need attention?",
    reviews: "What are guests telling us?",
    briefing:
      "Prepare a concise operating briefing in 3–5 bullet points for the latest business day. Use the data tools, compare with the same day last week, and explain any missing data.",
  },
};
