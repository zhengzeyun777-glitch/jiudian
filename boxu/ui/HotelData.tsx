import React from "react";
import { Database, RefreshCw } from "lucide-react";
import { useI18n } from "../../src/renderer/src/components/useI18n";
import { useHotelData } from "./useHotelData";

export function HotelData({
  connectionId,
  profile,
}: {
  connectionId: string;
  profile: string;
}): React.JSX.Element {
  const { t, locale } = useI18n();
  const { data, reload } = useHotelData(connectionId, profile);
  const zh = locale === "zh-CN";
  return (
    <div className="deck-data-page">
      <header className="deck-page-heading">
        <div>
          <h1>{t("boxu.hotelData")}</h1>
          <p>{t("boxu.dataIntro")}</p>
        </div>
        <button className="btn btn-secondary" onClick={reload}>
          <RefreshCw size={15} />
          {t("boxu.refresh")}
        </button>
      </header>
      {data?.status === "ready" ? (
        <>
          <section className="deck-data-status">
            <Database size={18} />
            <div>
              <h2>{data.hotel?.name}</h2>
              <p>
                {t("boxu.readOnly")} · SQLite · {t("boxu.cutoff")} {data.cutoff}
              </p>
            </div>
            {data.hotel?.demo && (
              <span className="deck-demo-tag">{t("boxu.demo")}</span>
            )}
          </section>
          <h2>{t("boxu.tables")}</h2>
          <div className="deck-table-list">
            {data.tables?.map((table) => (
              <details key={table.name}>
                <summary>
                  {table.name}
                  <span>{table.description}</span>
                </summary>
                <dl>
                  {Object.entries(table.fields).map(([name, description]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{description}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            ))}
          </div>
          <h2>{t("boxu.metricDefinitions")}</h2>
          <div className="deck-definition-list">
            {data.metrics?.map((metric) => (
              <details key={metric.name}>
                <summary>
                  {metric.label[zh ? "zh-CN" : "en"]}
                  <span>
                    {metric.unit} · {t("boxu.previousPeriod")}
                  </span>
                </summary>
                <pre>{metric.sql}</pre>
              </details>
            ))}
          </div>
          <h2>{t("boxu.knownGaps")}</h2>
          <ul>
            {data.knownGaps?.map((gap) => (
              <li key={gap}>{gap}</li>
            ))}
          </ul>
        </>
      ) : (
        <section className="deck-empty-data">
          <Database size={28} />
          <h2>
            {t(
              data?.status === "error"
                ? "boxu.dataError"
                : data?.status === "unavailable"
                  ? "boxu.localOnly"
                  : "boxu.connectData",
            )}
          </h2>
          <p>{t("boxu.installHelp")}</p>
          <code>npm run boxu:install</code>
          <p>{t("boxu.selectDemo")}</p>
          <p>{t("boxu.loginHelp")}</p>
          <button className="btn btn-secondary" onClick={reload}>
            {t("boxu.checkConnection")}
          </button>
        </section>
      )}
    </div>
  );
}
