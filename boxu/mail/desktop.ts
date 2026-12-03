import { app, ipcMain, Notification } from "electron";
import { spawn, execFileSync } from "child_process";
import {
  existsSync,
  readFileSync,
  mkdirSync,
  chmodSync,
  readdirSync,
  lstatSync,
  unlinkSync,
  statSync,
} from "fs";
import { join, resolve } from "path";
import { randomUUID } from "crypto";
import yaml from "js-yaml";
import readerScript from "../data/mail_check.py?asset&asarUnpack";
import reportsScript from "../data/mail_reports.py?asset&asarUnpack";
import jobsScript from "../data/mail_jobs.py?asset&asarUnpack";
import {
  HERMES_HOME,
  HERMES_PYTHON,
  hermesPythonArgs,
} from "../../src/main/installer";
import { getConnectionConfig } from "../../src/main/config";
import { getSecretsProvider, setProfileSecret } from "../../src/main/secrets";
import {
  isValidProfileName,
  profileHome,
  safeWriteFile,
} from "../../src/main/utils";
import { brand } from "../brand";
import type { MailState, MailSettings, MailRequest, MailReport } from "./types";

const SECRET = "BOXU_IMAP_PASSWORD";
const busy = new Set<string>();
function run(
  script: string,
  payload: unknown,
  home: string,
  engine = false,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const env: NodeJS.ProcessEnv = { ...process.env, HERMES_HOME: home };
    delete env.HERMES_PROFILE;
    delete env.BOXU_IMAP_PASSWORD;
    const child = spawn(
      HERMES_PYTHON,
      engine ? hermesPythonArgs([script]) : ["-I", script],
      {
        env,
        windowsHide: true,
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    let stdout = "";
    const timer = setTimeout(() => child.kill(), 45000);
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
      if (stdout.length > 2 * 1024 * 1024) child.kill();
    });
    child.stderr.resume(); // Credential-bearing server errors never reach renderer or logs.
    child.on("error", () => {
      clearTimeout(timer);
      reject(new Error("Mailbox service unavailable"));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      code === 0
        ? resolve(stdout.trim())
        : reject(
            new Error(
              "Mailbox operation failed; check settings and engine availability",
            ),
          );
    });
    child.stdin.on("error", () => {});
    child.stdin.end(JSON.stringify(payload));
  });
}
function writeJson(path: string, data: unknown): void {
  safeWriteFile(path, JSON.stringify(data, null, 2) + "\n");
  chmodSync(path, 0o600);
}
function readJson<T>(path: string, fallback: T): T {
  return existsSync(path)
    ? (JSON.parse(readFileSync(path, "utf8")) as T)
    : fallback;
}
function safeHome(profile: string): string {
  const home = profileHome(profile);
  for (const part of [
    home,
    join(home, "boxu-mail"),
    join(home, "scripts"),
    join(home, ".env"),
    join(home, "config.yaml"),
    ...[
      "settings.json",
      "reports.json",
      "new-state.json",
      "daily-state.json",
    ].map((name) => join(home, "boxu-mail", name)),
    ...["new", "daily"].map((mode) =>
      join(home, `scripts/boxu-mail-${mode}.py`),
    ),
  ])
    if (existsSync(part) && lstatSync(part).isSymbolicLink())
      throw new Error("Mailbox paths must not be symlinks");
  return home;
}
async function jobs(
  settings: MailSettings,
  home: string,
  remove = false,
): Promise<Record<string, string>> {
  const [hour, minute] = settings.dailyTime.split(":");
  return JSON.parse(
    await run(
      jobsScript,
      {
        action: remove ? "remove" : "save",
        ids: settings.watchIds,
        interval: settings.interval,
        dailySchedule: `${Number(minute)} ${Number(hour)} * * *`,
        timezone: settings.timezone,
        new: settings.new,
        daily: settings.daily,
      },
      home,
      true,
    ),
  ) as Record<string, string>;
}
async function collect(
  profile: string,
  settings: MailSettings,
  reports: MailReport[],
): Promise<MailReport[]> {
  const home = safeHome(profile);
  await run(
    jobsScript,
    { action: "restrict", ids: settings.watchIds },
    home,
    true,
  );
  const found = JSON.parse(
    await run(
      reportsScript,
      { ids: Object.values(settings.watchIds) },
      home,
      true,
    ),
  ) as MailReport[];
  for (const report of found) {
    if (reports.some((r) => r.id === report.id)) continue;
    reports.push(report);
    if (report.action && settings.notifications && Notification.isSupported())
      new Notification({
        title: brand.productName,
        body: "邮箱有需要你处理的事项 / Email needs your attention",
      }).show();
  }
  reports = reports.sort((a, b) => b.timestamp - a.timestamp).slice(0, 100);
  writeJson(join(home, "boxu-mail/reports.json"), reports);
  return reports;
}
function watchHealth(
  home: string,
  profile: string,
  settings: MailSettings | null,
): Pick<MailState, "watchStatus" | "lastFailure"> {
  const jobs = readJson<{
    jobs: Array<{ id: string; last_status?: string; last_run_at?: string }>;
  }>(join(home, "cron/jobs.json"), { jobs: [] });
  const failure =
    jobs.jobs
      .filter(
        (j) =>
          settings &&
          Object.values(settings.watchIds).includes(j.id) &&
          j.last_status &&
          j.last_status !== "ok" &&
          j.last_run_at,
      )
      .map((j) => j.last_run_at!)
      .sort()
      .at(-1) ?? null;
  let online = false;
  for (const root of [home, HERMES_HOME]) {
    const state = readJson<Record<string, unknown>>(
      join(root, "gateway_state.json"),
      {},
    );
    if (
      state.kind !== "hermes-gateway" ||
      state.gateway_state !== "running" ||
      typeof state.pid !== "number" ||
      !Number.isSafeInteger(state.pid) ||
      state.pid <= 0 ||
      typeof state.hermes_home !== "string" ||
      resolve(state.hermes_home) !== resolve(root)
    )
      continue;
    if (
      root !== home &&
      (!Array.isArray(state.served_profiles) ||
        !state.served_profiles.includes(profile))
    )
      continue;
    try {
      process.kill(state.pid, 0);
      const command = execFileSync(
        process.platform === "win32" ? "tasklist" : "ps",
        process.platform === "win32"
          ? ["/FI", `PID eq ${state.pid}`, "/FO", "CSV"]
          : ["-p", String(state.pid), "-o", "command="],
        { encoding: "utf8", timeout: 1000 },
      );
      online =
        /python/i.test(command) &&
        (process.platform === "win32" || /\bgateway\b/.test(command));
      if (online) break;
    } catch {
      /* An unconfirmed process is waiting, never an online guarantee. */
    }
  }
  return {
    watchStatus:
      !settings || !(settings.new || settings.daily)
        ? "paused"
        : online
          ? "watching"
          : "waiting",
    lastFailure: failure,
  };
}
export async function mailRequest(
  connectionId: unknown,
  profile: unknown,
  request: MailRequest,
): Promise<MailState> {
  if (typeof connectionId !== "string" || !isValidProfileName(profile))
    throw new Error("Invalid mailbox target");
  if (
    !request ||
    typeof request !== "object" ||
    !["status", "connect", "update", "disconnect", "read"].includes(
      request.action,
    )
  )
    throw new Error("Invalid mailbox operation");
  const conn = getConnectionConfig(connectionId);
  const revision = JSON.stringify(conn);
  const supported = conn.mode === "local" && profile !== "default";
  if (!supported) {
    if (request.action !== "status")
      throw new Error("Select a named assistant on a local connection first");
    return { supported: false, settings: null, reports: [] };
  }
  const home = safeHome(profile);
  const dir = join(home, "boxu-mail");
  const path = join(dir, "settings.json");
  let settings = readJson<MailSettings | null>(path, null);
  let reports = readJson<MailReport[]>(join(dir, "reports.json"), []);
  const assertCurrent = (): void => {
    if (JSON.stringify(getConnectionConfig(connectionId)) !== revision)
      throw new Error("Connection changed; reopen mailbox settings");
  };
  if (busy.has(home)) {
    if (request.action === "status")
      return {
        supported,
        settings,
        reports,
        ...watchHealth(home, profile, settings),
      };
    throw new Error("Mailbox operation in progress");
  }
  busy.add(home);
  let rollback: (() => Promise<void>) | undefined;
  try {
    if (request.action === "connect") {
      if (settings) throw new Error("Disconnect the current mailbox first");
      if (
        request.consent !== true ||
        !/^[\w.-]+$/.test(request.host) ||
        !request.user?.trim() ||
        !Number.isInteger(request.port) ||
        request.port < 1 ||
        request.port > 65535
      )
        throw new Error("Confirm consent and enter valid IMAP settings");
      new Intl.DateTimeFormat("en", { timeZone: request.timezone });
      const password =
        request.password || getSecretsProvider(profile).get(SECRET, profile);
      if (!password) throw new Error("Mailbox password is missing");
      const baseline = JSON.parse(
        await run(readerScript, { settings: request, password }, home),
      );
      assertCurrent();
      const files = [
        ".env",
        "config.yaml",
        "boxu-mail/settings.json",
        "boxu-mail/reports.json",
        "boxu-mail/new-state.json",
        "boxu-mail/daily-state.json",
        "scripts/boxu-mail-new.py",
        "scripts/boxu-mail-daily.py",
      ];
      const before = files.map((file) => {
        const path = join(home, file);
        return {
          path,
          content: existsSync(path) ? readFileSync(path) : null,
          mode: existsSync(path) ? statSync(path).mode : 0o600,
        };
      });
      const previousSecret =
        getSecretsProvider(profile).get(SECRET, profile) || "";
      let created: MailSettings | null = null;
      rollback = async () => {
        try {
          if (created && Object.keys(created.watchIds).length)
            await jobs(created, home, true);
        } finally {
          if (request.password && getSecretsProvider(profile).id === "env")
            setProfileSecret(SECRET, previousSecret, profile);
          for (const file of before) {
            if (file.content !== null) {
              safeWriteFile(file.path, file.content);
              chmodSync(file.path, file.mode);
            } else if (existsSync(file.path)) unlinkSync(file.path);
          }
        }
      };
      if (request.password) setProfileSecret(SECRET, request.password, profile);
      if (existsSync(join(home, ".env"))) chmodSync(join(home, ".env"), 0o600);
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      mkdirSync(join(home, "scripts"), { recursive: true });
      const source = readFileSync(readerScript, "utf8");
      for (const mode of ["new", "daily"])
        safeWriteFile(
          join(home, `scripts/boxu-mail-${mode}.py`),
          source.replace(
            "if __name__ == '__main__':",
            `if __name__ == '__main__':\n    sys.argv = [sys.argv[0], '${mode}']`,
          ),
        );
      // The engine forwards only this profile's named credential to its check script.
      const configPath = join(home, "config.yaml");
      const config = yaml.load(readFileSync(configPath, "utf8")) as Record<
        string,
        unknown
      >;
      const terminal = (config.terminal || {}) as Record<string, unknown>;
      const passthrough = Array.isArray(terminal.env_passthrough)
        ? terminal.env_passthrough
        : [];
      terminal.env_passthrough = [...new Set([...passthrough, SECRET])];
      config.terminal = terminal;
      safeWriteFile(configPath, yaml.dump(config));
      settings = {
        revision: randomUUID(),
        host: request.host,
        port: request.port,
        user: request.user.trim(),
        timezone: request.timezone,
        interval: 5,
        dailyTime: "08:00",
        new: true,
        daily: true,
        notifications: true,
        watchIds: {},
      };
      const account = {
        host: settings.host,
        port: settings.port,
        user: settings.user,
        revision: settings.revision,
      };
      writeJson(join(dir, "new-state.json"), { ...baseline, account });
      writeJson(join(dir, "daily-state.json"), {
        validity: baseline.validity,
        account,
      });
      created = settings;
      settings.watchIds = await jobs(settings, home);
      assertCurrent();
      writeJson(path, settings);
    } else if (request.action === "update") {
      if (
        !settings ||
        !Number.isInteger(request.interval) ||
        request.interval < 1 ||
        request.interval > 1440 ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(request.dailyTime) ||
        [request.new, request.daily, request.notifications].some(
          (v) => typeof v !== "boolean",
        )
      )
        throw new Error("Invalid mailbox schedule");
      settings = {
        ...settings,
        interval: request.interval,
        dailyTime: request.dailyTime,
        new: request.new,
        daily: request.daily,
        notifications: request.notifications,
      };
      settings.watchIds = await jobs(settings, home);
      assertCurrent();
      writeJson(path, settings);
    } else if (request.action === "disconnect") {
      if (settings) await jobs(settings, home, true);
      assertCurrent();
      if (getSecretsProvider(profile).id === "env")
        setProfileSecret(SECRET, "", profile);
      if (existsSync(join(home, ".env"))) chmodSync(join(home, ".env"), 0o600);
      if (existsSync(path)) unlinkSync(path);
      for (const mode of ["new", "daily"]) {
        const script = join(home, `scripts/boxu-mail-${mode}.py`);
        if (existsSync(script)) unlinkSync(script);
        const state = join(dir, `${mode}-state.json`);
        if (existsSync(state)) unlinkSync(state);
      }
      settings = null;
    } else if (request.action === "read") {
      reports = reports.map((r) =>
        r.id === request.id ? { ...r, unread: false } : r,
      );
      writeJson(join(dir, "reports.json"), reports);
    }
    if (settings) reports = await collect(profile, settings, reports);
    assertCurrent();
    return {
      supported,
      settings,
      reports,
      ...watchHealth(home, profile, settings),
    };
  } catch (error) {
    if (rollback) await rollback();
    throw error;
  } finally {
    busy.delete(home);
  }
}
export function registerMailbox(): void {
  ipcMain.handle(
    "boxu-mail",
    (_event, connectionId: unknown, profile: unknown, request: MailRequest) =>
      mailRequest(connectionId, profile, request),
  );
  // Harden existing watches on startup, then collect reports independently of the selected page.
  const collectProfiles = (): void => {
    const profiles = join(HERMES_HOME, "profiles");
    if (!existsSync(profiles)) return;
    for (const profile of readdirSync(profiles)) {
      if (
        !isValidProfileName(profile) ||
        !existsSync(join(profiles, profile, "boxu-mail/settings.json"))
      )
        continue;
      // Collection is profile-owned and must not assume a registry connection ID.
      void (async () => {
        const home = safeHome(profile);
        if (busy.has(home)) return;
        busy.add(home);
        try {
          const dir = join(home, "boxu-mail");
          const settings = readJson<MailSettings | null>(
            join(dir, "settings.json"),
            null,
          );
          if (settings)
            await collect(
              profile,
              settings,
              readJson<MailReport[]>(join(dir, "reports.json"), []),
            );
        } finally {
          busy.delete(home);
        }
      })().catch(() => {});
    }
  };
  collectProfiles();
  const timer = setInterval(collectProfiles, 60000);
  app.once("before-quit", () => clearInterval(timer));
}
