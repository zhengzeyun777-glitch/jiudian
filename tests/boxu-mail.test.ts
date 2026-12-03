import { beforeEach, afterEach, expect, it, vi } from "vitest";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  existsSync,
  mkdirSync,
  symlinkSync,
  rmSync,
} from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { EventEmitter } from "events";
import { PassThrough } from "stream";
const mock = vi.hoisted(() => ({
  home: "",
  root: "",
  rejectLocal: false,
  secret: "",
  failJobs: false,
  requests: [] as Array<{ script: string; payload: Record<string, unknown> }>,
}));
vi.mock("../boxu/data/mail_check.py?asset&asarUnpack", () => ({
  default: `${process.cwd()}/boxu/data/mail_check.py`,
}));
vi.mock("../boxu/data/mail_jobs.py?asset&asarUnpack", () => ({
  default: "jobs",
}));
vi.mock("../boxu/data/mail_reports.py?asset&asarUnpack", () => ({
  default: "reports",
}));
vi.mock("electron", () => ({
  app: { once: vi.fn() },
  ipcMain: { handle: vi.fn() },
  Notification: { isSupported: () => false },
}));
vi.mock("../src/main/installer", () => ({
  get HERMES_HOME() {
    return mock.root;
  },
  HERMES_PYTHON: "python",
  hermesPythonArgs: (args: string[]) => args,
}));
vi.mock("../src/main/config", () => ({
  getConnectionConfig: (id: string) => {
    if (mock.rejectLocal && id === "local")
      throw new Error("Unknown connection: local");
    return { mode: "local" };
  },
}));
vi.mock("../src/main/secrets", () => ({
  getSecretsProvider: () => ({ id: "env", get: () => mock.secret }),
  setProfileSecret: (_key: string, value: string) => {
    mock.secret = value;
  },
}));
vi.mock("../src/main/utils", () => ({
  isValidProfileName: (v: unknown) =>
    typeof v === "string" && /^[a-z-]+$/.test(v),
  profileHome: () => mock.home,
  safeWriteFile: (path: string, value: string) => writeFileSync(path, value),
}));
vi.mock("child_process", () => {
  const spawn = (
    _command: string,
    args: string[],
  ): EventEmitter & {
    stdin: PassThrough;
    stdout: PassThrough;
    stderr: PassThrough;
    kill: ReturnType<typeof vi.fn>;
  } => {
    const child = Object.assign(new EventEmitter(), {
      stdin: new PassThrough(),
      stdout: new PassThrough(),
      stderr: new PassThrough(),
      kill: vi.fn(),
    });
    let input = "";
    child.stdin.on("data", (chunk) => {
      input += String(chunk);
    });
    child.stdin.on("finish", () => {
      const payload = JSON.parse(input);
      const script = args[0].endsWith("mail_check.py") ? "reader" : args[0];
      mock.requests.push({ script, payload });
      queueMicrotask(() => {
        if (script === "jobs" && payload.action === "save" && mock.failJobs) {
          child.emit("close", 1);
          return;
        }
        child.stdout.write(
          script === "reader"
            ? JSON.stringify({ lastUid: 0, validity: "7" })
            : script === "jobs"
              ? JSON.stringify(
                  payload.action === "remove"
                    ? {}
                    : { new: "new-watch", daily: "daily-watch" },
                )
              : "[]",
        );
        child.emit("close", 0);
      });
    });
    return child;
  };
  return { spawn, default: { spawn } };
});
import { mailRequest, registerMailbox } from "../boxu/mail/desktop";
beforeEach(() => {
  mock.root = mkdtempSync(join(tmpdir(), "boxu-mail-"));
  mock.home = join(mock.root, "profiles", "hotel");
  mkdirSync(mock.home, { recursive: true });
  mock.rejectLocal = false;
  mock.secret = "";
  mock.failJobs = false;
  mock.requests = [];
  writeFileSync(
    join(mock.home, "config.yaml"),
    "model:\n  default: fake-model\n",
  );
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  rmSync(mock.root, { recursive: true, force: true });
  vi.useRealTimers();
  vi.restoreAllMocks();
});
// @lat: [[boxu#Tests#Mailbox lifecycle and secret isolation]]
it("connects with consent, auto-manages both watches, pauses and disconnects without config/log credentials", async () => {
  // The production script source is read, rather than retained in a password-bearing job definition.
  const connected = await mailRequest("local", "hotel", {
    action: "connect",
    host: "imap.example.invalid",
    port: 993,
    user: "fake-user",
    password: "test-secret-never-config",
    consent: true,
    timezone: "Asia/Shanghai",
  });
  expect(connected.settings).toMatchObject({
    interval: 5,
    dailyTime: "08:00",
    new: true,
    daily: true,
  });
  expect(mock.secret).toBe("test-secret-never-config");
  for (const path of [
    "config.yaml",
    "boxu-mail/settings.json",
    "scripts/boxu-mail-new.py",
    "scripts/boxu-mail-daily.py",
  ])
    expect(readFileSync(join(mock.home, path), "utf8")).not.toContain(
      mock.secret,
    );
  expect(
    mock.requests
      .filter((r) => r.script === "jobs")
      .every((r) => !JSON.stringify(r.payload).includes(mock.secret)),
  ).toBe(true);
  const paused = await mailRequest("local", "hotel", {
    action: "update",
    interval: 10,
    dailyTime: "09:15",
    new: false,
    daily: false,
    notifications: false,
  });
  expect(paused.settings?.new).toBe(false);
  expect(paused.settings?.daily).toBe(false);
  const disconnected = await mailRequest("local", "hotel", {
    action: "disconnect",
  });
  expect(disconnected.settings).toBeNull();
  expect(mock.secret).toBe("");
  expect(existsSync(join(mock.home, "boxu-mail/settings.json"))).toBe(false);
  expect(
    mock.requests.find(
      (r) => r.script === "jobs" && r.payload.action === "remove",
    )?.payload.ids,
  ).toEqual({ new: "new-watch", daily: "daily-watch" });
  expect(console.log).not.toHaveBeenCalled();
});
it("collects in the background without assuming a local registry ID and rejects linked report storage", async () => {
  await mailRequest("actual-local-id", "hotel", {
    action: "connect",
    host: "imap.example.invalid",
    port: 993,
    user: "fake",
    password: "local-test-only",
    consent: true,
    timezone: "UTC",
  });
  const count = mock.requests.filter((r) => r.script === "reports").length;
  mock.rejectLocal = true;
  vi.useFakeTimers();
  registerMailbox();
  await vi.advanceTimersByTimeAsync(0);
  expect(mock.requests.filter((r) => r.script === "reports")).toHaveLength(
    count + 1,
  );
  await vi.advanceTimersByTimeAsync(60000);
  expect(mock.requests.filter((r) => r.script === "reports")).toHaveLength(
    count + 2,
  );
  const reportPath = join(mock.home, "boxu-mail/reports.json");
  rmSync(reportPath);
  const outside = join(mock.root, "outside.json");
  writeFileSync(outside, "[]");
  symlinkSync(outside, reportPath);
  await expect(
    mailRequest("actual-local-id", "hotel", { action: "status" }),
  ).rejects.toThrow("symlinks");
  expect(readFileSync(outside, "utf8")).toBe("[]");
});
it("rejects default-profile mutations and missing consent before checking credentials", async () => {
  await expect(
    mailRequest("local", "default", { action: "disconnect" }),
  ).rejects.toThrow("named assistant");
  await expect(
    mailRequest("local", "hotel", {
      action: "connect",
      host: "imap.example.invalid",
      port: 993,
      user: "fake",
      password: "never-stored",
      consent: false,
      timezone: "UTC",
    }),
  ).rejects.toThrow("consent");
  expect(mock.secret).toBe("");
  expect(mock.requests).toEqual([]);
});

it("rolls back successful login when watch creation fails, preserving other credentials and files", async () => {
  mock.secret = "previous-secret";
  writeFileSync(join(mock.home, ".env"), "OTHER_KEY=preserved\n");
  const config = readFileSync(join(mock.home, "config.yaml"), "utf8");
  mock.failJobs = true;
  await expect(
    mailRequest("local", "hotel", {
      action: "connect",
      host: "imap.example.invalid",
      port: 993,
      user: "fake",
      password: "new-secret",
      consent: true,
      timezone: "UTC",
    }),
  ).rejects.toThrow();
  expect(mock.secret).toBe("previous-secret");
  expect(readFileSync(join(mock.home, ".env"), "utf8")).toBe(
    "OTHER_KEY=preserved\n",
  );
  expect(readFileSync(join(mock.home, "config.yaml"), "utf8")).toBe(config);
  expect(existsSync(join(mock.home, "scripts/boxu-mail-new.py"))).toBe(false);
  expect(existsSync(join(mock.home, "boxu-mail/settings.json"))).toBe(false);
});
it("disconnect deletes both pending bodies and cursors before another account connects", async () => {
  const request = {
    action: "connect" as const,
    host: "imap.example.invalid",
    port: 993,
    user: "first-account@example.invalid",
    password: "fake",
    consent: true,
    timezone: "UTC",
  };
  await mailRequest("local", "hotel", request);
  for (const mode of ["new", "daily"])
    writeFileSync(
      join(mock.home, `boxu-mail/${mode}-state.json`),
      JSON.stringify({
        pending: { body: "R2-OLD-ACCOUNT-PRIVATE-BODY" },
        lastUid: 9,
      }),
    );
  await mailRequest("local", "hotel", { action: "disconnect" });
  for (const mode of ["new", "daily"])
    expect(existsSync(join(mock.home, `boxu-mail/${mode}-state.json`))).toBe(
      false,
    );
  const next = await mailRequest("local", "hotel", {
    ...request,
    user: "second-account@example.invalid",
  });
  for (const mode of ["new", "daily"]) {
    const state = JSON.parse(
      readFileSync(join(mock.home, `boxu-mail/${mode}-state.json`), "utf8"),
    );
    expect(state.account.user).toBe(next.settings?.user);
    expect(JSON.stringify(state)).not.toContain("R2-OLD-ACCOUNT-PRIVATE-BODY");
  }
});
it("distinguishes enabled watches from missing gateway and the latest job failure", async () => {
  const result = await mailRequest("local", "hotel", {
    action: "connect",
    host: "imap.example.invalid",
    port: 993,
    user: "fake",
    password: "fake",
    consent: true,
    timezone: "UTC",
  });
  expect(result).toMatchObject({ watchStatus: "waiting", lastFailure: null });
  mkdirSync(join(mock.home, "cron"), { recursive: true });
  writeFileSync(
    join(mock.home, "cron/jobs.json"),
    JSON.stringify({
      jobs: [
        {
          id: "new-watch",
          last_status: "error",
          last_run_at: "2026-12-03T12:00:00Z",
        },
      ],
    }),
  );
  expect(
    await mailRequest("local", "hotel", { action: "status" }),
  ).toMatchObject({
    watchStatus: "waiting",
    lastFailure: "2026-12-03T12:00:00Z",
  });
});
