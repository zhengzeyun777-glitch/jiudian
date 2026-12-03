import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Database,
  RefreshCw,
  Timer,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useI18n } from "../../src/renderer/src/components/useI18n";
import { useHotelData } from "./useHotelData";
import { brandName } from "../brand";
import mark from "../assets/mark.svg";
import type { HotelMetric } from "../data/types";
import { ProactiveReports } from "./ProactiveReports";

function Metric({
  metric,
  cutoff,
  currency,
}: {
  metric: HotelMetric;
  cutoff?: string;
  currency: string;
}): React.JSX.Element {
  const { locale, t } = useI18n();
  const reduced = useReducedMotion();
  const [value, setValue] = useState(metric.value);
  useEffect(() => {
    if (reduced || value === null || metric.value === null) {
      setValue(metric.value);
      return;
    }
    const start = performance.now();
    const from = value;
    const target = metric.value;
    let frame = 0;
    const step = (now: number): void => {
      const progress = Math.min((now - start) / 400, 1);
      setValue(from + (target - from) * progress);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // The animation begins only when the source number changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metric.value, reduced]);
  const formatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: metric.decimals,
    minimumFractionDigits: metric.decimals,
  });
  const delta =
    metric.value !== null && metric.previous !== null
      ? metric.value - metric.previous
      : null;
  const gradient = React.useId().replace(/:/g, "");
  const series = metric.series.filter((n): n is number => n !== null);
  const low = Math.min(...series),
    high = Math.max(...series);
  const segments: string[][] = [[]];
  metric.series.forEach((n, i) => {
    if (n === null) {
      if (segments.at(-1)?.length) segments.push([]);
    } else
      segments
        .at(-1)
        ?.push(
          `${(i * 100) / 6},${29 - ((n - low) / Math.max(high - low, 1)) * 24}`,
        );
  });
  return (
    <article
      className="deck-metric"
      title={`${t("boxu.source")}: SQLite · ${cutoff}\n${metric.reason || metric.sql}`}
    >
      <span className="deck-metric-label">
        {metric.label[locale === "zh-CN" ? "zh-CN" : "en"]}
      </span>
      <div className="deck-metric-value">
        {value === null ? "—" : formatter.format(value)}
        <span>{metric.unit === "CNY" ? currency : metric.unit}</span>
      </div>
      <span
        className="deck-metric-comparison"
        data-direction={delta === null ? "none" : delta >= 0 ? "up" : "down"}
      >
        {delta === null
          ? t("boxu.missingComparison")
          : `${delta >= 0 ? "↑ +" : "↓ −"}${formatter.format(Math.abs(delta))}${metric.unit === "%" ? " pp" : ""} · ${t("boxu.sameDayLastWeek")}`}
      </span>
      {metric.value === null && (
        <p className="deck-metric-reason">
          {metric.reason || t("boxu.missingMetric")}
        </p>
      )}
      <svg
        className="deck-sparkline"
        viewBox="0 0 100 32"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--accent-text)"
              stopOpacity=".24"
            />
            <stop
              offset="100%"
              stopColor="var(--accent-text)"
              stopOpacity="0"
            />
          </linearGradient>
        </defs>
        {segments
          .filter((s) => s.length)
          .map((segment, i) => (
            <g key={i}>
              <polygon
                points={`${segment[0].split(",")[0]},32 ${segment.join(" ")} ${segment.at(-1)?.split(",")[0]},32`}
                fill={`url(#${gradient})`}
              />
              <polyline points={segment.join(" ")} />
            </g>
          ))}
      </svg>
    </article>
  );
}

export function Dashboard({
  connectionId,
  profile,
  fullscreen,
  visible,
  children,
  onData,
  onRoutines,
  onChat,
  onBrain,
  onApprovalHost,
  onReport,
}: {
  connectionId: string;
  profile: string;
  fullscreen: boolean;
  visible: boolean;
  children: React.ReactNode;
  onData: () => void;
  onRoutines: () => void;
  onChat: () => void;
  onBrain: () => void;
  onApprovalHost: (element: HTMLDivElement | null) => void;
  onReport: (sessionId: string) => Promise<void>;
}): React.JSX.Element {
  const { t, locale } = useI18n();
  const { data, reload } = useHotelData(connectionId, profile);
  const [model, setModel] = useState("");
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    let alive = true;
    setModel("");
    const load = (): void => {
      void window.hermesAPI
        .getModelConfig?.(profile)
        .then((c) => {
          if (alive) setModel(c.model);
        })
        .catch(() => {});
    };
    load();
    const unsubscribe = window.hermesAPI.onModelLibraryChanged?.(load);
    return () => {
      alive = false;
      unsubscribe?.();
    };
  }, [profile, connectionId]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  const ready = data?.status === "ready";
  const hasMetrics = !!data?.metrics?.length;
  return (
    <div
      className={`deck-dashboard ${fullscreen ? "deck-full-conversation" : ""}`}
      style={{ display: visible ? "flex" : "none" }}
    >
      <header className="deck-topbar">
        <div className="deck-store">
          <img src={mark} alt="" width="28" height="28" />
          <div>
            <strong>{data?.hotel?.name || brandName(locale)}</strong>
            <span>
              {data?.cutoff
                ? `${t("boxu.businessDate")} ${data.cutoff}`
                : t("boxu.operationsAssistant")}
            </span>
          </div>
          {data?.hotel?.demo && (
            <span className="deck-demo-tag">{t("boxu.demo")}</span>
          )}
        </div>
        <div className="deck-top-status">
          <button onClick={onData}>
            <span className={`deck-status-dot ${ready ? "is-live" : ""}`} />
            {t(
              ready
                ? "boxu.dataReady"
                : data?.status === "incomplete"
                  ? "boxu.dataIncomplete"
                  : "boxu.dataNotConnected",
            )}
          </button>
          <button onClick={onBrain}>{model || t("boxu.modelSettings")}</button>
          <time>{time.toLocaleTimeString(locale, { hour12: false })}</time>
        </div>
      </header>
      <div className="deck-canvas">
        <section
          className={`deck-metrics ${hasMetrics ? "" : "is-empty"}`}
          aria-label={t("boxu.metrics")}
        >
          {hasMetrics ? (
            data.metrics?.map((metric) => (
              <Metric
                key={metric.name}
                metric={metric}
                cutoff={data.cutoff}
                currency={data.hotel?.currency || "CNY"}
              />
            ))
          ) : (
            <>
              <Database size={22} />
              <div>
                <h2>{t("boxu.connectData")}</h2>
                <p>
                  {t(
                    data?.status === "error"
                      ? "boxu.dataError"
                      : "boxu.noFakeNumbers",
                  )}
                </p>
              </div>
              <button className="btn btn-primary" onClick={onData}>
                {t("boxu.connect")}
                <ArrowRight size={15} />
              </button>
            </>
          )}
        </section>
        <div className="deck-main-grid">
          <section className="deck-panel deck-dialogue">
            <header className="deck-panel-heading">
              <h1>{t("boxu.dialogueCore")}</h1>
              <button onClick={onChat}>
                {t("boxu.openConversation")}
                <ArrowUpRight size={14} />
              </button>
            </header>
            {children}
          </section>
          <aside className="deck-side-panels">
            <ProactiveReports
              connectionId={connectionId}
              profile={profile}
              onOpen={onReport}
            />
            <section className="deck-panel">
              <header className="deck-panel-heading">
                <h2>{t("boxu.confirmations")}</h2>
              </header>
              <div className="deck-confirmation-body" ref={onApprovalHost}>
                <p className="deck-confirmation-hint">
                  {t("boxu.confirmationsHint")}
                </p>
              </div>
            </section>
            <section className="deck-panel">
              <header className="deck-panel-heading">
                <h2>{t("boxu.routinesAndAssistant")}</h2>
                <Timer size={16} />
              </header>
              <p>{t("boxu.routineHint")}</p>
              <button className="deck-text-button" onClick={onRoutines}>
                {t("boxu.manageRoutines")}
                <ArrowRight size={14} />
              </button>
            </section>
          </aside>
        </div>
        <footer className="deck-canvas-footer">
          <span>
            {t("boxu.readOnly")} · {profile}
          </span>
          <button onClick={reload}>
            <RefreshCw size={12} />
            {t("boxu.refresh")}
          </button>
        </footer>
      </div>
    </div>
  );
}
