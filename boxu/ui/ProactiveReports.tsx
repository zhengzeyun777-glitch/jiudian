import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "../../src/renderer/src/components/useI18n";
import { useMailbox } from "./useMailbox";
export function ProactiveReports({
  connectionId,
  profile,
  onOpen,
}: {
  connectionId: string;
  profile: string;
  onOpen: (sessionId: string) => Promise<void>;
}): React.JSX.Element {
  const { t, locale } = useI18n();
  const { state, error, act } = useMailbox(connectionId, profile);
  const [opening, setOpening] = useState(false);
  const [openError, setOpenError] = useState(false);
  return (
    <section className="deck-panel boxu-reports">
      <header className="deck-panel-heading">
        <h2>{t("boxu.proactiveReports")}</h2>
      </header>
      {openError && <p role="alert">{t("boxu.mailError")}</p>}
      {error ? (
        <p>{t("boxu.mailError")}</p>
      ) : !state?.reports.length ? (
        <p>{t("boxu.noReports")}</p>
      ) : (
        <ol>
          {state.reports.map((report) => (
            <li key={report.id}>
              <button
                disabled={opening}
                onClick={async () => {
                  setOpening(true);
                  setOpenError(false);
                  try {
                    await onOpen(report.sessionId);
                    await act({ action: "read", id: report.id });
                  } catch {
                    setOpenError(true);
                  } finally {
                    setOpening(false);
                  }
                }}
              >
                <span className="boxu-report-meta">
                  {report.unread && (
                    <span
                      className="boxu-report-unread"
                      aria-label={t("boxu.unread")}
                    />
                  )}
                  <time>
                    {new Date(report.timestamp).toLocaleString(locale)}
                  </time>
                  {report.action && <strong>{t("boxu.needsAction")}</strong>}
                </span>
                <span>{report.text.replace("[ACTION]", "").slice(0, 220)}</span>
                <ArrowRight size={14} />
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
