import React, { useState } from "react";
import { useI18n } from "../../src/renderer/src/components/useI18n";
import { useMailbox } from "./useMailbox";
export function Mailbox({
  connectionId,
  profile,
}: {
  connectionId: string;
  profile: string;
}): React.JSX.Element {
  const { t } = useI18n();
  const { state, error, busy, act } = useMailbox(connectionId, profile);
  const [host, setHost] = useState("");
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [port, setPort] = useState(993);
  const settings = state?.settings;
  return (
    <main className="deck-data-page boxu-mail-page">
      <header className="deck-page-heading">
        <h1>{t("boxu.email")}</h1>
        <p>{t("boxu.mailIntro")}</p>
      </header>
      {error && <p role="alert">{t(`boxu.${error}`)}</p>}
      {state && !state.supported ? (
        <p>{t("boxu.mailNamedLocal")}</p>
      ) : !settings ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void act({
              action: "connect",
              host,
              user,
              password,
              port,
              consent,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }).finally(() => setPassword(""));
          }}
        >
          <label>
            {t("boxu.imapHost")}
            <input
              value={host}
              required
              autoComplete="off"
              onChange={(e) => setHost(e.target.value)}
              placeholder="imap.example.com"
            />
          </label>
          <label>
            {t("boxu.imapPort")}
            <input
              type="number"
              min="1"
              max="65535"
              value={port}
              onChange={(e) => setPort(Number(e.target.value))}
            />
          </label>
          <label>
            {t("boxu.mailAccount")}
            <input
              value={user}
              required
              autoComplete="username"
              onChange={(e) => setUser(e.target.value)}
            />
          </label>
          <label>
            {t("boxu.mailPassword")}
            <input
              type="password"
              value={password}
              autoComplete="new-password"
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <p>{t("boxu.mailCredentialHint")}</p>
          <p>{t("boxu.mailRuntimeRequired")}</p>
          <label className="boxu-mail-consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            {t("boxu.mailConsent")}
          </label>
          <button
            className="btn btn-primary"
            disabled={busy || !consent || !state}
          >
            {busy ? t("common.loading") : t("boxu.connectMailbox")}
          </button>
        </form>
      ) : (
        <section className="boxu-mail-connected">
          <h2>
            {t(
              state.watchStatus === "watching"
                ? "boxu.mailWatching"
                : state.watchStatus === "waiting"
                  ? "boxu.mailWaiting"
                  : "boxu.mailPaused",
            )}
          </h2>
          <p>
            {settings.user} · {settings.host}
          </p>
          <p>
            {t(
              settings.new || settings.daily
                ? "boxu.mailEnabled"
                : "boxu.mailPaused",
            )}
          </p>
          {state.lastFailure && (
            <p role="status">
              {t("boxu.mailLastFailure", { time: state.lastFailure })}
            </p>
          )}
          <p>{t("boxu.mailRuntimeRequired")}</p>
          <p>{t("boxu.mailReadonly")}</p>
          <form
            key={JSON.stringify(settings)}
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              void act({
                action: "update",
                interval: Number(form.get("interval")),
                dailyTime: String(form.get("dailyTime")),
                new: form.has("new"),
                daily: form.has("daily"),
                notifications: form.has("notifications"),
              });
            }}
          >
            <label className="boxu-mail-check">
              <input type="checkbox" name="new" defaultChecked={settings.new} />
              {t("boxu.mailNewWatch")}
            </label>
            <label>
              {t("boxu.mailInterval")}
              <input
                name="interval"
                type="number"
                min="1"
                max="1440"
                defaultValue={settings.interval}
              />
            </label>
            <label className="boxu-mail-check">
              <input
                type="checkbox"
                name="daily"
                defaultChecked={settings.daily}
              />
              {t("boxu.mailDaily")}
            </label>
            <label>
              {t("boxu.mailDailyTime")} ({settings.timezone})
              <input
                name="dailyTime"
                type="time"
                defaultValue={settings.dailyTime}
                required
              />
            </label>
            <label className="boxu-mail-check">
              <input
                type="checkbox"
                name="notifications"
                defaultChecked={settings.notifications}
              />
              {t("boxu.mailNotifications")}
            </label>
            <button className="btn btn-primary" disabled={busy}>
              {t("common.save")}
            </button>
          </form>
          <button
            className="btn btn-secondary"
            disabled={busy}
            onClick={() =>
              void act({
                action: "update",
                ...settings,
                new: false,
                daily: false,
              })
            }
          >
            {t("boxu.pauseMailbox")}
          </button>
          <button
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => void act({ action: "disconnect" })}
          >
            {t("boxu.disconnectMailbox")}
          </button>
        </section>
      )}
    </main>
  );
}
