# Boxu hotel operations

Boxu adds a config-driven local hotel data contract and restrained executive cockpit while keeping the full upstream Agent, conversations, tools and connection authority.

## Brand and installation identity

A single brand configuration supplies display names, app identity, assets, attribution and an optional update feed; existing desktop settings and engine homes remain available.

[[boxu/brand.ts#brandName]] supplies UI identity and [[boxu/brand.ts#canCheckForUpdates]] rejects an empty or unsafe feed. `boxu/electron-builder.cjs` overrides the inherited builder configuration. `boxu/user-data.ts` runs before installer imports and selects an existing legacy directory without copying Chromium data. Usage analytics are disabled by the brand gate even if previous consent is true; see [[analytics]].

## Hotel data contract

Each trusted configuration describes one SQLite source, table and field explanations, four to six metric definitions, a data cutoff and known gaps.

[[boxu/data/hotel.py#validate_config]] checks the contract. [[boxu/data/hotel.py#HotelData#snapshot]] computes cutoff-day metrics and seven-day series directly from SQL, returning NULL plus an explicit reason when configured daily/channel completeness is not satisfied. `boxu/docs/example.hotel.json` and `boxu/docs/ADAPTATION.md` explain mapping and independent reconciliation. Only Local data is available; [[boxu/data/desktop.ts#hotelSnapshot]] rejects remote targets and rechecks connection configuration after the subprocess.

## Read-only tools and context

MCP uses the installed Hermes Python standard library, a read-only SQLite URI, query_only and an authorizer; it accepts no path arguments and bounds statements, rows, bytes and execution time.

[[boxu/data/hotel.py#HotelData#query]] and [[boxu/data/hotel.py#call_tool]] serve get_context, list_tables, describe_table, query and get_metric. [[boxu/data/hotel.py#HotelData#handbook]] generates the data dictionary. [[boxu/data/install.py#install]] writes DATA.md and requires SOUL to obtain current dates/accounting from get_context, which reloads configuration each call. The --refresh command checks database/config/cutoff/persona consistency before regenerating the handbook. Full Agent tools remain enabled: the MCP boundary is not a sandbox for terminal or other tools.

## Isolated demo lifecycle

The installer owns only manifest-listed files in boxu-demo, records backups before replacement, preflights the fixed allowlist and all ancestors, refuses links, active/running assistants and modified files, and never copies credentials.

[[boxu/data/generate.py#generate]] creates 180 deterministic fictional days without guest identities. Repeat installation is content-idempotent; dry-run does not write. An already-running single-profile Hermes gateway can detect the new directory, enable multiplex hosting and persist gateway.multiplex_profiles=true in its default configuration; the installer does not perform that write. Uninstall removes only unchanged owned files and preserves user/runtime additions. The local morning routine is paused with no external recipient. The engine recognizes the profile-local stdio MCP registration.

## Cockpit and navigation

The cockpit directly contains the retained upstream Chat and complete ChatInput; switching to the conversation view changes layout without remounting or resending.

[[boxu/ui/Dashboard.tsx#Dashboard]] uses scoped data and renders the same retained Chat as children. Approval cards are portalled from the owning Chat with the original callbacks and request owner. Proactive reports come from completed email cron sessions; an interactive continuation carries only the final assistant conclusion as explicitly untrusted quotation because raw mail must not enter a full-tool chat. The six primary entries retain all other screens under Advanced; connections group Brain, Channels, Hotel data and Email. No model data means a setup action, never synthetic dashboard numbers.

## Speech and motion

The voice core follows actual microphone/playback amplitude, while macOS system speech provides a free local TTS option through the existing cancellable playback chain.

[[boxu/ui/VoiceCore.tsx#VoiceCore]] has idle/listening/thinking/speaking states and honors reduced motion and visibility. [[boxu/data/mac-speech.ts#synthesizeMacSpeech]] uses say and afconvert, bounds requests and removes temporary files. Existing MiniMax and STT integrations remain; streaming full-duplex interruption is future work described in `boxu/docs/DEPLOYMENT.md`. See [[speech-playback]].

## Tests

Regression tests distinguish deterministic business results, isolation and safety from real model and audio-device acceptance.

### Independent metric reconciliation

The expected occupancy, ADR, RevPAR, revenue and direct share are independently accumulated from raw rows, including an empty-range NULL case, rather than reusing metric SQL.

### Read-only query boundary

Write operations, ATTACH, PRAGMA mutation, extensions, multi-statements, oversized results, path arguments and long recursive queries are rejected without changing the database hash.

### Configuration validation

Missing fields, invalid types, empty SQL, missing language labels and unsupported source types fail explicitly before a source can be treated as ready.

### Isolated installation lifecycle

Dry-run leaves all bytes untouched, repeated install is identical, default files and credentials stay separate, and uninstall restores owned content while refusing modified files.

### Brand and language contracts

Tests verify the default theme/font, brand values, empty or unsafe update feeds, analytics silence and equal nonempty English and Chinese copy keys.

### Native speech keeps target authority

A configured system voice bypasses vendor requests, receives cancellation and rejects a result after the selected connection changes.

### Cockpit approvals retain the conversation owner

A live gateway approval is portalled into the cockpit and denied through the same runtime session and request ID, with the card removed after resolution.


### Streaming YAML preservation

Model selection updates mapping or legacy scalar streaming flags without crossing line boundaries or discarding adjacent comments.

### Read-only mail gate

A local fake IMAP server verifies no model wakeup for an unchanged inbox, incremental new UIDs, EXAMINE/BODY.PEEK without mutations, mailbox identity rejection and the daily time window.

The newest-first digest marks incomplete coverage and unknown timestamps; size preflight, bounded literals, fields and batch bytes protect resource budgets.

### Mailbox lifecycle and secret isolation

Connection requires explicit model-processing consent, creates both default watches, supports pause and removes both on disconnect while keeping credentials out of settings, config, task payloads and logs.

Failed setup rolls back its own changes; disconnect deletes both raw pending states and cursors, and account generations plus live UIDVALIDITY guard retries.

### Shared data refresh

Refreshing hotel data updates all views of that connection and profile, including the bottom status bar, without refreshing another profile.

### Unattended watch permissions

Both email jobs retain explicit zero toolsets on create, update and upgrade; already-restricted jobs are not rewritten. Real-engine fake-model verification attempts a terminal injection and requires that its marker never appears.

### Report continuation trust boundary

Only the last assistant conclusion enters full-tool continuation, marked as untrusted quotation; raw email, prior analysis, tool results and attachments are excluded.

### Local fixtures stay out of packages

The shipped file allowlist includes the installer and product resources while excluding the fake model, IMAP and UI orchestration fixtures.

## Profile-owned email watch

Mail consent creates a five-minute gated triage and morning digest with zero model tools; trusted scripts supply mail, while ordinary interactive chats retain full tools.

[[boxu/mail/desktop.ts#mailRequest]] rejects default and non-local mutation, stores credentials through existing [[src/main/secrets/index.ts#setProfileSecret]], and never includes passwords in job/settings JSON or logs. The existing env backend is a 0600 plaintext credential file; external command providers remain read-only. [[boxu/data/mail_check.py#check]] uses read-only EXAMINE and BODY.PEEK with UIDVALIDITY and bounded batches. Empty polls return wakeAgent:false; failed batches retry before advancing the cursor. Engine cron APIs own locking and scheduling. [[boxu/data/mail_reports.py]] reads completed runs through SessionDB's cron index, including opaque unified-runtime IDs. [[boxu/ui/Mailbox.tsx#Mailbox]] exposes consent and watch controls; [[boxu/ui/ProactiveReports.tsx#ProactiveReports]] shows unread, reverse-chronological items. The UI separates configured watches, verified gateway liveness and the latest failure. See boxu/docs/MAIL.md for concrete authority limits and future OAuth connectors.

## Responsive cockpit and native chrome

The cockpit fills available width and remaining height, scales numerals at 1728 and 2200 pixels, and reserves native macOS window controls only outside fullscreen.

[[boxu/ui/VoiceCore.tsx#LiveVoiceCore]] follows the original ChatInput recording/transcribing state, Chat loading state and cancellable playback amplitude. Numeric typography uses proportional IBM Plex Sans with tabular figures, preserving punctuation widths. Sparklines split at NULL points and fill each segment independently. Technical status remains available under the status bar's Advanced disclosure. The compact core uses a horizontal flex row and a padded transcript boundary; scrolling retains upstream behavior. Floating pets mount for every active run as upstream, respect existing selections and reserve composer space; newly installed demo profiles default them off.


## Main-page terminology

Chinese navigation, model connections and appearance settings use localized operating copy; vendor, theme and font names retain their official spelling.

Counted tool summaries, slash descriptions, approvals and microphone failures use existing i18n routes. Settings and About take the desktop name from brand configuration and hide unavailable update controls.

## Local fake-model wiring

Loopback-only OpenAI and TLS IMAP fixtures exercise real engine streaming, hotel MCP calls, approvals and unattended email without borrowing credentials or judging analysis quality.

[[boxu/tests/e2e_local.py#prepare]] creates only an explicit isolated runtime and app copy. [[boxu/tests/fake_model.py#reply]] scripts responses from actual tool results; [[boxu/data/mail_jobs.py]] fixes enabled_toolsets=[] on create/update and hardens existing watches without rescheduling.

## Complete data with undefined ratios

A complete closed day is ready even when its ratios have zero denominators; those values stay NULL with a specific reason rather than becoming zero or missing-data warnings.

[[boxu/data/hotel.py#HotelData#metric_reason]] distinguishes missing required rows from undefined ratios. Every expected day and channel needs an explicit row, including zeros for closures and zero sales. The generated handbook and adaptation contract share that rule. Installation prints the gateway default-migration notice before writing any files.
