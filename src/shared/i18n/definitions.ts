import { getLocale, type AppLocale } from "./index";

/**
 * Definitions that live outside the i18n namespaces: messaging-platform field
 * labels, toolset cards, slash-command descriptions, main-process menu and
 * dialog strings. They are keyed by their English source text so the data
 * modules stay readable, and are resolved to the active locale at render time.
 */
export const DEFINITIONS_BE: Record<string, string> = {
  // ── Toolset cards ────────────────────────────────────────────────────────
  "Web search": "Вэб-пошук",
  "Use the configured Hermes web/search backend. This still requires a working web backend in config.":
    "Выкарыстоўвае наладжаны ў Hermes бэкенд вэб-пошуку. Усё яшчэ патрабуе працоўнага вэб-бэкенда ў канфігурацыі.",
  Browser: "Браўзер",
  "Use a local browser session for live web pages without a separate search provider.":
    "Выкарыстоўвае лакальную сесію браўзера для жывых вэб-старонак без асобнага правайдэра пошуку.",
  Terminal: "Тэрмінал",
  "Run shell commands on this machine from the messaging platform.":
    "Выконвае каманды абалонкі на гэтай машыне з платформы паведамленняў.",
  Files: "Файлы",
  "Read and write files reachable by Hermes from the messaging platform.":
    "Чытае і запісвае файлы, даступныя Hermes, з платформы паведамленняў.",
  "Code execution": "Выкананне кода",
  "Run local code execution tools from the messaging platform.":
    "Запускае лакальныя інструменты выканання кода з платформы паведамленняў.",
  Vision: "Бачанне",
  "Analyze images sent through the messaging platform.":
    "Аналізуе выявы, дасланыя праз платформу паведамленняў.",
  "Image generation": "Генерацыя выяў",
  "Generate images from the messaging platform.":
    "Генеруе выявы з платформы паведамленняў.",
  "Text to speech": "Сінтэз маўлення",
  "Create speech/audio responses from messages.":
    "Стварае маўленчыя і аўдыёадказы на паведамленні.",
  Skills: "Навыкі",
  "List, inspect, and manage Hermes skills.":
    "Паказвае, аглядае і кіруе навыкамі Hermes.",
  Memory: "Памяць",
  "Read and update Hermes memory.": "Чытае і абнаўляе памяць Hermes.",
  "Session search": "Пошук па сесіях",
  "Search previous Hermes sessions.": "Шукае ў папярэдніх сесіях Hermes.",
  Clarify: "Удакладненне",
  "Ask clarification questions before acting.":
    "Задае ўдакладняльныя пытанні перад дзеяннем.",
  Schedules: "Расклады",
  "Create and manage scheduled jobs.":
    "Стварае і кіруе запланаванымі задачамі.",
  Todos: "Задачы",
  "Manage task lists and temporary todos.":
    "Кіруе спісамі задач і тымчасовымі задачамі.",
  Messaging: "Паведамленні",
  "Send messages through configured messaging platforms.":
    "Дасылае паведамленні праз наладжаныя платформы паведамленняў.",
  Kanban: "Канбан",
  "Read and manage Hermes kanban tasks.":
    "Чытае і кіруе задачамі Канбана Hermes.",
  Delegation: "Дэлегаванне",
  "Delegate work to other agents.": "Перадае працу іншым агентам.",
  "Mixture of agents": "Ансамбль агентаў",
  "Use multiple agents for comparison or consensus.":
    "Выкарыстоўвае некалькі агентаў для параўнання або кансэнсусу.",

  // ── Messaging platform field descriptions ────────────────────────────────
  "Telegram bot token from BotFather": "Токен бота Telegram ад BotFather",
  "Comma-separated Telegram user IDs allowed to use the bot":
    "ID карыстальнікаў Telegram, якім дазволена карыстацца ботам (праз коску)",
  "Optional proxy URL used by the Telegram adapter":
    "Неабавязковы URL проксі для адаптара Telegram",
  "Discord bot token from the Developer Portal":
    "Токен бота Discord з партала распрацоўшчыкаў",
  "Comma-separated Discord user IDs allowed to use the bot":
    "ID карыстальнікаў Discord, якім дазволена карыстацца ботам (праз коску)",
  "Legacy allow-list for Discord channels":
    "Стары спіс дазволеных каналаў Discord",
  "Discord reply behavior used by the gateway":
    "Паводзіны адказаў Discord, якія выкарыстоўвае шлюз",
  "Slack bot token (xoxb-...)": "Токен бота Slack (xoxb-…)",
  "Slack Socket Mode app token (xapp-...)":
    "Токен праграмы Slack Socket Mode (xapp-…)",
  "Mattermost server base URL": "Базавы URL сервера Mattermost",
  "Mattermost personal access token": "Асабісты токен доступу Mattermost",
  "Comma-separated Mattermost users allowed to use the bot":
    "Карыстальнікі Mattermost, якім дазволена карыстацца ботам (праз коску)",
  "Matrix homeserver URL": "URL хатняга сервера Matrix",
  "Matrix account access token": "Токен доступу да акаўнта Matrix",
  "Matrix user ID, e.g. @hermes:example.org":
    "ID карыстальніка Matrix, напр. @hermes:example.org",
  "Comma-separated Matrix users allowed to use the bot":
    "Карыстальнікі Matrix, якім дазволена карыстацца ботам (праз коску)",
  "signal-cli REST API base URL, e.g. http://127.0.0.1:8080":
    "Базавы URL REST API signal-cli, напр. http://127.0.0.1:8080",
  "Signal account phone number registered with the bridge":
    "Нумар тэлефона акаўнта Signal, зарэгістраваны ў мастку",
  "Comma-separated Signal users allowed to use the bot":
    "Карыстальнікі Signal, якім дазволена карыстацца ботам (праз коску)",
  "Legacy Desktop Signal phone number setting":
    "Старая налада нумара тэлефона Signal для праграмы",
  "Enable the WhatsApp gateway adapter": "Уключыць адаптар шлюза WhatsApp",
  "WhatsApp bridge mode": "Рэжым мастка WhatsApp",
  "Comma-separated WhatsApp users allowed to use the bot":
    "Карыстальнікі WhatsApp, якім дазволена карыстацца ботам (праз коску)",
  "Legacy Desktop WhatsApp bridge URL":
    "Стары URL мастка WhatsApp для праграмы",
  "Legacy Desktop WhatsApp bridge token":
    "Стары токен мастка WhatsApp для праграмы",
  "BlueBubbles server URL": "URL сервера BlueBubbles",
  "BlueBubbles server password": "Пароль сервера BlueBubbles",
  "Comma-separated iMessage senders allowed to use the bot":
    "Адпраўнікі iMessage, якім дазволена карыстацца ботам (праз коску)",
  "Legacy Desktop BlueBubbles server URL":
    "Стары URL сервера BlueBubbles для праграмы",
  "Home Assistant base URL, e.g. https://homeassistant.local:8123":
    "Базавы URL Home Assistant, напр. https://homeassistant.local:8123",
  "Long-lived access token from Home Assistant":
    "Доўгатэрміновы токен доступу Home Assistant",
  "Email address to send and receive from":
    "Адрас электроннай пошты для дасылання і атрымання",
  "Email account password or app password":
    "Пароль акаўнта электроннай пошты або пароль праграмы",
  "IMAP server host, e.g. imap.gmail.com":
    "Хост сервера IMAP, напр. imap.gmail.com",
  "SMTP server host, e.g. smtp.gmail.com":
    "Хост сервера SMTP, напр. smtp.gmail.com",
  "Legacy Desktop IMAP server setting":
    "Старая налада сервера IMAP для праграмы",
  "Legacy Desktop SMTP server setting":
    "Старая налада сервера SMTP для праграмы",
  "Twilio Account SID": "SID акаўнта Twilio",
  "Twilio Auth Token": "Токен аўтэнтыфікацыі Twilio",
  "Legacy Desktop Twilio sender number":
    "Стары нумар адпраўніка Twilio для праграмы",
  "Legacy Desktop SMS provider setting":
    "Старая налада SMS-правайдэра для праграмы",
  "DingTalk client ID (App key)": "ID кліента DingTalk (ключ праграмы)",
  "DingTalk client secret (App secret)":
    "Сакрэт кліента DingTalk (сакрэт праграмы)",
  "Legacy Desktop DingTalk app key":
    "Стары ключ праграмы DingTalk для праграмы",
  "Legacy Desktop DingTalk app secret":
    "Стары сакрэт праграмы DingTalk для праграмы",
  "Feishu / Lark app ID": "ID праграмы Feishu / Lark",
  "Feishu / Lark app secret": "Сакрэт праграмы Feishu / Lark",
  "Feishu / Lark encrypt key": "Ключ шыфравання Feishu / Lark",
  "Feishu / Lark verification token": "Токен праверкі Feishu / Lark",
  "WeCom group bot ID": "ID групавога бота WeCom",
  "WeCom group bot secret": "Сакрэт групавога бота WeCom",
  "WeCom corp ID": "ID карпарацыі WeCom",
  "WeCom app corp secret": "Карпаратыўны сакрэт праграмы WeCom",
  "WeCom app agent ID": "ID агента праграмы WeCom",
  "WeCom callback verification token":
    "Токен праверкі зваротнага выкліку WeCom",
  "WeCom callback AES encoding key":
    "Ключ кадавання AES для зваротных выклікаў WeCom",
  "Legacy Desktop WeCom corp ID": "Стары ID карпарацыі WeCom для праграмы",
  "Legacy Desktop WeCom agent ID": "Стары ID агента WeCom для праграмы",
  "WeChat Official Account ID": "ID афіцыйнага акаўнта WeChat",
  "WeChat callback token": "Токен зваротнага выкліку WeChat",
  "WeChat platform base URL": "Базавы URL платформы WeChat",
  "Legacy Desktop WeChat bot token": "Стары токен бота WeChat для праграмы",
  "QQ bot app ID": "ID праграмы бота QQ",
  "QQ bot client secret": "Сакрэт кліента бота QQ",
  "Comma-separated QQ users allowed to use the bot":
    "Карыстальнікі QQ, якім дазволена карыстацца ботам (праз коску)",
  "Enable webhook ingestion": "Уключыць прыём вэбхукаў",
  "HTTP port for webhook delivery": "HTTP-порт для дастаўкі вэбхукаў",
  "Shared secret used to verify webhook senders":
    "Агульны сакрэт для праверкі адпраўнікоў вэбхукаў",
  "Expose Hermes through its OpenAI-compatible HTTP API":
    "Адкрыць Hermes праз яго HTTP API, сумяшчальны з OpenAI",
  "Bearer token required by the local API server":
    "Bearer-токен, патрэбны лакальнаму API-серверу",
  "Port used by the API server": "Порт, які выкарыстоўвае API-сервер",
  "Host interface for the API server": "Сеткавы інтэрфейс для API-сервера",
  "Model name exposed by the API server":
    "Назва мадэлі, якую паказвае API-сервер",

  // ── Messaging platform cards ─────────────────────────────────────────────
  "DMs, groups, and topics": "Асабістыя паведамленні, групы і тэмы",
  "DMs, channels, and threads": "Асабістыя паведамленні, каналы і галіны",
  "Socket Mode": "Рэжым Socket",
  "Channels and direct messages": "Каналы і асабістыя паведамленні",
  "Rooms and direct messages": "Пакоі і асабістыя паведамленні",
  "Bundled bridge, QR sign-in": "Убудаваны масток, уваход праз QR-код",
  "Connect through a signal-cli REST bridge.":
    "Падключэнне праз REST-масток signal-cli.",
  "Via a BlueBubbles server": "Праз сервер BlueBubbles",
  "Smart home via Home Assistant": "Разумны дом праз Home Assistant",
  Email: "Пошта",
  "Talk to Hermes through an IMAP/SMTP mailbox.":
    "Размова з Hermes праз паштовую скрыню IMAP/SMTP.",
  "Send and receive text messages via Twilio.":
    "Дасыланне і атрыманне тэкставых паведамленняў праз Twilio.",
  "DingTalk groups": "Групы DingTalk",
  "Groups and direct messages": "Групы і асабістыя паведамленні",
  "WeCom (group bot)": "WeCom (групавы бот)",
  "Send-only WeCom group bot via webhook.":
    "Групавы бот WeCom толькі для дасылання праз вэбхук.",
  "WeCom (app)": "WeCom (праграма)",
  "Two-way WeCom integration via callback app.":
    "Двухбаковая інтэграцыя WeCom праз праграму зваротных выклікаў.",
  "WeChat (Official Account)": "WeChat (афіцыйны акаўнт)",
  "Connect a WeChat Official Account.": "Падключыць афіцыйны акаўнт WeChat.",
  "QQ Bot": "Бот QQ",
  "QQ Open Platform bot": "Бот платформы QQ Open Platform",
  "Tencent Yuanbao": "Tencent Yuanbao",
  "API server": "API-сервер",
  "Expose Hermes as an OpenAI-compatible HTTP API for tools like Open WebUI.":
    "Адкрыць Hermes як HTTP API, сумяшчальны з OpenAI, для такіх інструментаў, як Open WebUI.",
  Webhooks: "Вэбхукі",
  "Receive events from GitHub, GitLab, and other webhook sources.":
    "Атрымліваць падзеі з GitHub, GitLab і іншых крыніц вэбхукаў.",

  // ── Slash commands ───────────────────────────────────────────────────────
  "Start a new chat": "Пачаць новы чат",
  "Clear conversation history": "Ачысціць гісторыю размовы",
  "Ask a side question without affecting context":
    "Задаць пабочнае пытанне, не ўплываючы на кантэкст",
  "Approve a pending action": "Пацвердзіць дзеянне, якое чакае выканання",
  "Deny a pending action": "Адхіліць дзеянне, якое чакае выканання",
  "Show current agent status": "Паказаць бягучы стан агента",
  "Reset conversation context": "Скінуць кантэкст размовы",
  "Compact and summarize the conversation": "Сціснуць і падсумаваць размову",
  "Undo the last action": "Адмяніць апошняе дзеянне",
  "Retry the last failed action": "Паўтарыць апошняе няўдалае дзеянне",
  "Toggle priority processing (lower latency)":
    "Пераключыць прыярытэтную апрацоўку (меншая затрымка)",
  "Compress conversation with optional focus topic":
    "Сціснуць размову з неабавязковай тэмай фокусу",
  "Show token usage, cost, and rate limits":
    "Паказаць выкарыстанне токенаў, кошт і ліміты",
  "Show diagnostics and debug info":
    "Паказаць дыягностыку і адладкавую інфармацыю",
  "Lock the agent onto a persistent cross-turn goal (Ralph loop)":
    "Замацаваць за агентам пастаянную мэту паміж ходамі (Ralph loop)",
  "Learn a reusable skill from files, URLs, notes, or this chat":
    "Вывучыць шматразовы навык з файлаў, URL, нататак або гэтага чату",
  "Steer the in-flight agent without interrupting it":
    "Скіраваць агента падчас працы, не перапыняючы яго",
  "Queue a follow-up to run after the current turn":
    "Паставіць у чаргу наступнае дзеянне пасля бягучага ходу",
  "Update Hermes to the latest version": "Абнавіць Hermes да апошняй версіі",
  "Search the web": "Знайсці ў сетцы",
  "Generate an image": "Згенераваць выяву",
  "Browse a URL": "Адкрыць URL",
  "Write or execute code": "Напісаць або выканаць код",
  "Read or write files": "Чытаць або запісваць файлы",
  "Run a shell command": "Выканаць каманду абалонкі",
  "Show available commands and help": "Паказаць даступныя каманды і даведку",
  "List available tools": "Паказаць спіс даступных інструментаў",
  "List installed skills": "Паказаць усталяваныя навыкі",
  "Reload the skills directory without restarting":
    "Перазагрузіць каталог навыкаў без перазапуску",
  "List or operate on kanban tasks": "Паказаць або апрацаваць задачы Канбана",
  "Show curator status (usage-ranked skills)":
    "Паказаць стан куратара (навыкі па частаце выкарыстання)",
  "Open model picker": "Адкрыць выбар мадэлі",
  "Open Desktop settings": "Адкрыць налады праграмы",
  "Explain the selected content": "Растлумачыць выбраны змест",
  "Show available commands": "Паказаць даступныя каманды",
  "Open Kanban board": "Адкрыць дошку Канбана",
  "Pages & settings": "Старонкі і налады",
  "Tools & skills": "Інструменты і навыкі",
  "Open Agents page": "Адкрыць старонку агентаў",
  "Open Office 3D page": "Адкрыць старонку «Офіс 3D»",
  "Open Discover page": "Адкрыць старонку «Агляд»",
  "Open Providers page": "Адкрыць старонку правайдэраў",
  "Open Schedules page": "Адкрыць старонку раскладаў",
  "Open Gateway status page": "Адкрыць старонку стану шлюза",
  "Show agent memory": "Паказаць памяць агента",
  "Show current persona": "Паказаць бягучую персону",
  "Show the current persona": "Паказаць бягучую персону",
  "Show available toolsets": "Паказаць даступныя наборы інструментаў",
  "Toggle fast mode": "Пераключыць хуткі рэжым",
  "Show token usage": "Паказаць выкарыстанне токенаў",
  "Show Hermes version": "Паказаць версію Hermes",

  // ── Voice input errors ───────────────────────────────────────────────────
  "No speech detected.": "Маўленне не распазнана.",
  "Voice input isn't available here.": "Галасавы ўвод тут недаступны.",
  "Microphone access was denied or is unavailable.":
    "У доступе да мікрафона адмоўлена або мікрафон недаступны.",

  // ── Inline errors ────────────────────────────────────────────────────────
  "Failed to load": "Не ўдалося загрузіць",
  "Failed to create job": "Не ўдалося стварыць задачу",
  "Failed to remove job": "Не ўдалося выдаліць задачу",
  "Failed to update job": "Не ўдалося абнавіць задачу",
  "Failed to trigger job": "Не ўдалося запусціць задачу",
  "Failed to load registry": "Не ўдалося загрузіць рэестр",
  "Failed to load models": "Не ўдалося загрузіць мадэлі",
  "Failed to write config": "Не ўдалося запісаць канфігурацыю",
  "Install failed": "Усталяванне не ўдалося",
  "Failed to create profile": "Не ўдалося стварыць профіль",

  // ── Main-process menu, context menu, dialogs ─────────────────────────────
  Chat: "Чат",
  "New Chat": "Новы чат",
  "Search Sessions": "Пошук сесій",
  Edit: "Праўка",
  View: "Выгляд",
  Window: "Акно",
  Help: "Даведка",
  "Toggle Developer Tools": "Інструменты распрацоўшчыка",
  "Hermes Agent on GitHub": "Hermes Agent на GitHub",
  "Pool provider": "Провайдэр пула",
  "Pool API key": "API-ключ пула",
  "Pool label": "Пазнака пула",
  "Report an Issue": "Паведаміць пра праблему",
  "Select All": "Выбраць усё",
  "Copy entire chat (text)": "Капіяваць увесь чат (тэкст)",
  "Copy entire chat (Markdown)": "Капіяваць увесь чат (Markdown)",
  "Administrator Password Required": "Патрэбны пароль адміністратара",
  "Administrator Password": "Пароль адміністратара",
  "Secret Required": "Патрэбны сакрэт",
  "Migrating from OpenClaw": "Пераход з OpenClaw",
  "Updating Hermes Agent": "Абнаўленне Hermes Agent",
  "Checking prerequisites": "Праверка папярэдніх умоў",
  "Setting up package manager": "Наладжванне менеджара пакетаў",
  "Setting up Python": "Наладжванне Python",
  "Downloading Hermes Agent": "Спампоўка Hermes Agent",
  "Creating Python environment": "Стварэнне асяроддзя Python",
  "Installing dependencies": "Усталяванне залежнасцей",
  "Finishing setup": "Завяршэнне наладжвання",
  "Restore Hermes backup": "Аднавіць рэзервовую копію Hermes",
  "Restore this Hermes backup?": "Аднавіць гэтую рэзервовую копію Hermes?",
  Cancel: "Скасаваць",
  "Restore backup": "Аднавіць копію",
  "Archive:": "Архіў:",
  "Local profile:": "Лакальны профіль:",
  "This replaces configuration, credentials, sessions and other backup contents. Provider backups may also restore files outside this profile.":
    "Гэта заменіць канфігурацыю, уліковыя даныя, сесіі і іншы змест рэзервовай копіі. Копіі правайдэраў могуць таксама аднаўляць файлы па-за гэтым профілем.",
  "Hermes is not installed.": "Hermes не ўсталяваны.",
  "Hermes is not installed. Please install it first.":
    "Hermes не ўсталяваны. Спачатку ўсталюйце яго.",
  "The installer needs your password": "Усталёўшчыку патрэбны ваш пароль",
  "Backup import cancelled.": "Імпарт рэзервовай копіі скасаваны.",
  "Could not confirm backup import.":
    "Не ўдалося пацвердзіць імпарт рэзервовай копіі.",

  // ── Registry field labels ────────────────────────────────────────────────
  Transport: "Транспарт",
  Command: "Каманда",
  Environment: "Асяроддзе",
  Permissions: "Дазволы",
  Model: "Мадэль",
  Tools: "Інструменты",
  Entry: "Запіс",
  Requires: "Патрабуе",
  "Requires Hermes": "Патрабуе Hermes",
  Category: "Катэгорыя",
  Platforms: "Платформы",
  Tags: "Тэгі",
  License: "Ліцэнзія",
  Author: "Аўтар",
  Version: "Версія",

  // ── Registry errors ────────────────────────────────
  "No files found for this entry": "Для гэтага запісу не знойдзена файлаў",
  "MCP entry has no path": "Запіс MCP не мае шляху",
  "MCP manifest has no connection config":
    "У маніфесце MCP няма канфігурацыі падключэння",
  "Already configured": "Ужо наладжана",
  "Skill entry has no path": "Запіс навыку не мае шляху",
  "Workflow entry has no path": "Запіс працэсу не мае шляху",
  "Agent entry has no path": "Запіс агента не мае шляху",
  "Agent persona is empty": "Персона агента пустая",
  "Failed to write agent persona (SOUL.md)":
    "Не ўдалося запісаць персону агента (SOUL.md)",
  "Unknown item kind": "Невядомы тып элемента",

  // ── Installer / backup import ─────────────────────
  "Starting installation...": "Пачатак усталёўкі...",
  "Backup import requires a Local connection.":
    "Імпарт рэзервовай копіі патрабуе лакальнага падключэння.",
  "Connection changed; backup import cancelled.":
    "Падключэнне змянілася; імпарт рэзервовай копіі скасаваны.",
  "Import archive path is required.": "Патрабуецца шлях да архіва імпарту.",
  "Import archive does not exist.": "Архіў імпарту не існуе.",
  "Import archive must be a file.": "Архіў імпарту мусіць быць файлам.",
  "Import archive is not readable.": "Архіў імпарту не чытаецца.",
  "No OpenClaw installation found.": "Усталёўка OpenClaw не знойдзена.",

  // ── Gateway credential prompts ────────────────────
  "An agent command needs administrator (sudo) access to continue. Your password is sent only to the requesting Hermes Agent's sudo prompt and is never stored.":
    "Каманда агента патрабуе правоў адміністратара (sudo), каб працягнуць. Ваш пароль перадаецца толькі ў адказ на запыт sudo таго Hermes Agent, які яго запытаў, і ніколі не захоўваецца.",
  "Hermes needs your sudo password": "Hermes патрабуе ваш пароль sudo",
  "Hermes needs a secret value": "Hermes патрабуе сакрэтнае значэнне",

  // ── Sudo password dialog (native) ──────────────────
  "Hermes needs your computer password":
    "Hermes патрабуе пароль вашага камп'ютара",
  "The installer will install browser libraries that require administrator access. You'll only be asked once — the password is used locally and never stored.":
    "Усталёўшчык усталюе бібліятэкі браўзера, якія патрабуюць правоў адміністратара. Вас спытаюць толькі раз — пароль выкарыстоўваецца лакальна і ніколі не захоўваецца.",
  Password: "Пароль",
  Continue: "Працягнуць",
};

// Built-in descriptions follow Hermes Agent's existing Chinese locale.
export const DEFINITIONS_ZH: Record<string, string> = {
  Chat: "对话",
  "Pages & settings": "页面与设置",
  "Tools & skills": "工具与技能",
  "Hermes Agent": "助手",
  "No speech detected.": "未检测到语音。",
  "Voice input isn't available here.": "当前环境无法使用语音输入。",
  "Microphone access was denied or is unavailable.":
    "麦克风访问被拒绝或设备不可用。",
  "Transcription failed.": "语音转写失败。",
  "Start a new chat": "开始新对话",
  "Clear conversation history": "清空对话历史",
  "Ask a side question without affecting context": "插入旁支问题且不影响上下文",
  "Approve a pending action": "批准待执行操作",
  "Deny a pending action": "拒绝待执行操作",
  "Show current agent status": "查看助手状态",
  "Reset conversation context": "重置对话上下文",
  "Compact and summarize the conversation": "压缩并总结对话",
  "Undo the last action": "撤销上一步操作",
  "Retry the last failed action": "重试失败操作",
  "Toggle priority processing (lower latency)": "切换优先处理以降低延迟",
  "Compress conversation with optional focus topic": "按指定主题压缩对话",
  "Show token usage, cost, and rate limits": "查看用量、费用与速率限制",
  "Show diagnostics and debug info": "查看诊断与调试信息",
  "Lock the agent onto a persistent cross-turn goal (Ralph loop)":
    "设置持续跨轮执行的目标",
  "Learn a reusable skill from files, URLs, notes, or this chat":
    "从文件、网址、笔记或对话中学习技能",
  "Steer the in-flight agent without interrupting it": "引导正在执行的助手",
  "Queue a follow-up to run after the current turn": "排队在当前轮后继续执行",
  "Update Hermes to the latest version": "更新 Hermes Agent",
  "Search the web": "搜索网页",
  "Generate an image": "生成图片",
  "Browse a URL": "浏览网址",
  "Write or execute code": "编写或执行代码",
  "Read or write files": "读写文件",
  "Run a shell command": "运行终端命令",
  "Show available commands and help": "显示命令与帮助",
  "List available tools": "列出可用工具",
  "List installed skills": "列出已安装技能",
  "Reload the skills directory without restarting": "重新载入技能目录",
  "List or operate on kanban tasks": "查看或操作看板任务",
  "Show curator status (usage-ranked skills)": "查看技能整理状态",
  "Open model picker": "打开模型选择器",
  "Open Agents page": "打开助手页",
  "Open Office 3D page": "打开办公室页",
  "Open Discover page": "打开发现页",
  "Open Providers page": "打开服务商页",
  "Open Schedules page": "打开定时任务页",
  "Open Gateway status page": "打开网关状态页",
  "Show agent memory": "查看助手记忆",
  "Show current persona": "查看当前人格",
  "Show Hermes version": "查看 Hermes 版本",
  "Acknowledge platform start pings without a reply":
    "静默确认平台的 start 探测，不作回复",
  "Start a new session (fresh session ID + history)":
    "开始新会话（全新的会话 ID 与历史）",
  "Enable or inspect Telegram DM topic sessions":
    "启用或查看 Telegram 私聊话题会话",
  "Clear screen and start a new session": "清屏并开始新会话",
  "Force a full UI repaint (recovers from terminal drift)":
    "强制完整重绘界面（修复终端显示错乱）",
  "Show conversation history": "显示对话历史",
  "Export the current conversation (bare /save shows usage)":
    "导出当前对话（直接输入 /save 查看用法）",
  "Retry the last message (resend to agent)":
    "重试上一条消息（重新发送给代理）",
  "Compose your next prompt in $EDITOR (markdown), then send it":
    "在 $EDITOR 中撰写下一条提示词（markdown），然后发送",
  "Back up N user turns and re-prompt (default 1)":
    "回退 N 个用户回合并重新提问（默认 1）",
  "Rewind to an earlier prompt to edit & resend it, or fork from there (Esc Esc)":
    "回溯到之前的提示以编辑并重新发送,或从该处分叉 (Esc Esc)",
  "Set a title for the current session": "为当前会话设置标题",
  "Hand off this session to a messaging platform (Telegram, Discord, etc.)":
    "将此会话移交到消息平台（Telegram、Discord 等）",
  "Branch the current session (new thread on Discord/Telegram/Slack/Matrix; --here stays here)":
    "从当前会话分支（在 Discord/Telegram/Slack/Matrix 上新建话题；--here 留在当前位置）",
  "Show, list, create, or prune isolated git worktrees":
    "显示、列出、创建或清理隔离的 git worktree",
  "Compress conversation context (add 'here [N]' to keep recent N turns; --preview shows what would happen)":
    "压缩对话上下文（加上 'here [N]' 可保留最近 N 个回合；--preview 预览效果）",
  "List or restore filesystem checkpoints (restores keep your hand-edits; --all overrides)":
    "列出或恢复文件系统检查点（恢复时保留你的手动修改；--all 强制覆盖）",
  "Create or restore state snapshots of Hermes config/state":
    "创建或恢复 Hermes 配置/状态的快照",
  "Export a profile (config, skills, theme) to a shareable archive":
    "将配置档（配置、技能、主题）导出为可分享的归档",
  "Import a shared profile archive as a new profile":
    "将分享的配置档归档导入为新配置档",
  "Kill all running background processes": "终止所有正在运行的后台进程",
  "Drop a turn lost when Hermes restarted so this chat's queue runs again":
    "丢弃 Hermes 重启时丢失的回合，让此聊天的队列继续运行",
  "Pause new work globally (emergency stop); '/pause off' resumes":
    "全局暂停新工作（紧急停止）；'/pause off' 恢复",
  "Approve a pending dangerous command": "批准待处理的危险命令",
  "Deny a pending dangerous command (optionally with a reason)":
    "拒绝待处理的危险命令（可附带原因）",
  "Run a prompt in a separate background session":
    "在独立的后台会话中运行提示词",
  "Ask a side question about the current conversation without interrupting it":
    "就当前对话顺带提问，不打断进行中的工作",
  "Show active agents and running tasks": "显示活跃的代理与运行中的任务",
  "Open the learning journey timeline": "打开学习历程时间线",
  "Queue a prompt for the next turn, or list/edit/rm/move/clear queued prompts":
    "将提示词排入下一回合，或 list/edit/rm/move/clear 队列中的提示词",
  "Inject a message after the next tool call without interrupting":
    "在下一次工具调用后插入一条消息，不打断执行",
  "Set a standing goal Hermes works on across turns until achieved":
    "设定一个长期目标，Hermes 会跨回合持续推进直到达成",
  "Set a recurring prompt that re-enters this session when idle":
    "设置一条周期性提示词，在空闲时重新进入此会话",
  "Review this conversation now and save lessons to memory/skills":
    "立即回顾本次对话，并将经验保存到记忆/技能",
  "Spawn an independent subagent to review the work just discussed (PR, code, docs)":
    "派出独立子代理审查刚讨论的工作（PR、代码、文档）",
  "Re-run a prompt on a recurring interval in this session":
    "在此会话中按固定间隔重复运行一条提示词",
  "Write a markdown implementation plan to .hermes/plans/ without executing anything":
    "将 markdown 实施计划写入 .hermes/plans/，不执行任何操作",
  "Run one prompt through the default Mixture of Agents preset, then restore your model":
    "用默认的 Mixture of Agents 预设运行一条提示词，然后恢复你的模型",
  "Add or manage extra criteria on the active goal":
    "为当前目标添加或管理附加标准",
  "Show session, model, token, and context info":
    "显示会话、模型、token 与上下文信息",
  "Show Docker egress proxy status": "显示 Docker 出站代理状态",
  "Show detailed context window view with usage gauge, category breakdown, compression stats, and throughput":
    "显示详细的上下文窗口视图：用量仪表、分类占比、压缩统计与吞吐量",
  "Show your slash command access (admin / user)":
    "显示你的斜杠命令权限（admin / user）",
  "Show active profile name and home directory": "显示当前配置档名称与主目录",
  "Set this chat as the home channel": "将此聊天设为主频道",
  "Resume a previously-named session": "恢复此前命名过的会话",
  "Browse and resume previous sessions": "浏览并恢复以前的会话",
  "Show current configuration": "显示当前配置",
  "Switch model (session-scoped; --global to persist)":
    "切换模型（仅限本会话；--global 持久保存）",
  "Toggle codex app-server runtime for OpenAI/Codex models":
    "为 OpenAI/Codex 模型开关 codex app-server 运行时",
  "Set a predefined personality": "设置预定义人格",
  "Toggle the context/model status bar": "开关上下文/模型状态栏",
  "Toggle a color-coded battery indicator in the status bar":
    "开关状态栏中的彩色电量指示器",
  "Toggle [HH:MM] timestamps on messages and /history":
    "开关消息和 /history 中的 [HH:MM] 时间戳",
  "Show git changes in the working directory": "显示工作目录中的 git 变更",
  "Cycle tool progress display: off -> new -> all -> verbose":
    "循环切换工具进度显示：off -> new -> all -> verbose",
  "Toggle focus view — show only your prompt and the final response":
    "开关专注视图 — 只显示你的提示词和最终回复",
  "Toggle gateway runtime-metadata footer on final replies":
    "开关最终回复中的网关运行时元数据页脚",
  "Toggle YOLO mode (skip all dangerous command approvals)":
    "开关 YOLO 模式（跳过所有危险命令审批）",
  "Show or set the persistent dangerous-command approval mode":
    "显示或设置持久的危险命令审批模式",
  "Manage reasoning effort and display": "管理推理力度与显示",
  "Fast mode — OpenAI Priority Processing / Anthropic Fast Mode (normal/fast/auto/cold/ultrafast)":
    "快速模式 — OpenAI Priority Processing / Anthropic Fast Mode（normal/fast/auto/cold）",
  "Show or change the display skin/theme": "显示或更换显示主题",
  "Pick the TUI busy-indicator style": "选择 TUI 忙碌指示器样式",
  "Toggle voice mode": "开关语音模式",
  "Toggle the 'Hey Hermes' wake word listener": "开关 'Hey Hermes' 唤醒词监听",
  "Control how messages behave while Hermes is working":
    "控制 Hermes 工作期间收到消息时的处理方式",
  "Manage tools: /tools [list|disable|enable] [name...]":
    "管理工具：/tools [list|disable|enable] [name...]",
  "List available toolsets": "列出可用的工具集",
  "Search, install, inspect, or manage skills": "搜索、安装、查看或管理技能",
  "Review pending memory writes / toggle the approval gate":
    "审阅待写入的记忆 / 开关审批门控",
  "List skill bundles (aliases /<name> for multiple skills)":
    "列出技能包（为多个技能提供 /<name> 别名）",
  "Toggle or adopt a petdex mascot (/pet, /pet list, /pet <slug>)":
    "开关或领养 petdex 吉祥物（/pet、/pet list、/pet <slug>）",
  "Generate a new petdex pet from a description":
    "根据描述生成一只新的 petdex 宠物",
  "Learn a reusable skill from anything you describe (dirs, URLs, this chat, notes)":
    "从你描述的任何内容学习可复用技能（目录、URL、本次聊天、笔记）",
  "Generate or update AGENTS.md project instructions from a repo scan":
    "扫描仓库以生成或更新 AGENTS.md 项目说明",
  "Manage scheduled tasks": "管理定时任务",
  "Review suggested automations (accept/dismiss)":
    "审阅推荐的自动化（accept/dismiss）",
  "Set up an automation from a blueprint template": "基于蓝图模板创建自动化",
  "Background skill maintenance (status, run, pin, archive, list-archived)":
    "后台技能维护（status、run、pin、archive、list-archived）",
  "Multi-profile collaboration board (tasks, links, comments)":
    "多配置档协作看板（任务、链接、评论）",
  "Reload .env variables into the running session":
    "将 .env 变量重新加载到运行中的会话",
  "Reload MCP servers from config": "从配置重新加载 MCP 服务器",
  "Re-scan ~/.hermes/skills/ for newly installed or removed skills":
    "重新扫描 ~/.hermes/skills/ 以发现新安装或已移除的技能",
  "Connect browser tools to your live Chromium-family browser via CDP":
    "通过 CDP 将浏览器工具接入你正在运行的 Chromium 系浏览器",
  "List installed plugins and their status": "列出已安装的插件及其状态",
  "Browse all commands and skills (paginated)": "浏览全部命令与技能（分页）",
  "Show available commands (/help skills lists skill commands, /help <text> filters)":
    "显示可用命令（/help skills 列出技能命令，/help <text> 过滤）",
  "Open the fuzzy command palette (also Ctrl+P)":
    "打开模糊搜索命令面板（也可按 Ctrl+P）",
  "Gracefully restart the gateway after draining active runs":
    "等待活跃运行结束后平滑重启网关",
  "Show token usage and rate limits; `reset` redeems a banked Codex limit reset":
    "显示 token 用量与速率限制；`reset` 兑换已存下的 Codex 限额重置",
  "View your Nous plan and change it in the browser":
    "查看你的 Nous 套餐并在浏览器中更改",
  "Sign in with a Nous account (keeps your connectors)":
    "使用 Nous 账号登录（保留你的连接器）",
  "Show your Nous balance and manage billing on the portal":
    "显示你的 Nous 余额并在门户中管理账单",
  "Show usage insights and analytics": "显示用量洞察与分析",
  "Show gateway/messaging platform status": "显示网关/消息平台状态",
  "Pause, resume, or list a failing gateway platform":
    "暂停、恢复或列出出错的网关平台",
  "Copy the last assistant response to clipboard":
    "将最后一条助手回复复制到剪贴板",
  "Attach clipboard image from your clipboard": "附加剪贴板中的图片",
  "Attach a local image file for your next prompt":
    "为下一条提示词附加本地图片文件",
  "Update Hermes Agent to the latest version": "将 Hermes Agent 更新到最新版本",
  "Show Hermes Agent version": "显示 Hermes Agent 版本",
  "Upload debug report (system info + logs) and get shareable links":
    "上传调试报告（系统信息 + 日志）并获取可分享链接",
  "Exit the CLI (use --delete to also remove session history)":
    "退出 CLI（加 --delete 可同时删除会话历史）",
  "Open Desktop settings": "打开应用设置",
  "Explain the selected content": "解释选中内容",
  "Show available commands": "显示可用命令",
  "Open Kanban board": "打开看板",
  "Show the current persona": "查看当前人格",
  "Show available toolsets": "查看可用工具集",
  "Show installed skills": "查看已安装技能",
  "Toggle fast mode": "切换快速模式",
  "Show token usage": "查看用量",
  "Turn automatic pruning of old sessions on or off":
    "开启或关闭旧会话自动清理",
};

/** Перакладае радок-вызначэнне, калі актыўная мова — беларуская. */
export function localizeDefinition(
  text: string,
  locale: AppLocale = getLocale(),
): string {
  if (locale === "zh-CN") {
    const alias = text.match(/^Hermes Agent command (\/[^\s]+)$/);
    return DEFINITIONS_ZH[text] ?? (alias ? `助手命令 ${alias[1]}` : text);
  }
  if (locale !== "be" || !Object.hasOwn(DEFINITIONS_BE, text)) return text;
  return DEFINITIONS_BE[text] ?? text;
}
