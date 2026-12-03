import {
  speechPlaybackSnapshot,
  subscribeSpeechPlayback,
  speechOutputLevel,
} from "../../src/renderer/src/screens/Chat/speech-playback";
import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useI18n } from "../../src/renderer/src/components/useI18n";

export type VoiceState = "idle" | "listening" | "thinking" | "speaking";
export function VoiceCore({
  state,
  level = 0,
}: {
  state: VoiceState;
  level?: number;
}): React.JSX.Element {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(!document.hidden);
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const update = (): void => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const wave = Array.from({ length: 64 }, (_, i) => {
    const angle = (i / 64) * Math.PI * 2;
    const radius =
      64 +
      (state === "listening" || state === "speaking"
        ? Math.sin(i * 1.8) * 14 * (reduced ? 0 : level)
        : 0);
    return `${100 + Math.cos(angle) * radius},${100 + Math.sin(angle) * radius}`;
  }).join(" ");
  return (
    <div
      className="deck-voice"
      data-state={state}
      data-visible={visible}
      role="img"
      aria-label={t(`boxu.voice.${state}`)}
    >
      <svg ref={svg} viewBox="0 0 200 200" aria-hidden="true">
        <circle className="deck-voice-guide" cx="100" cy="100" r="82" />
        <circle className="deck-voice-inner" cx="100" cy="100" r="45" />
        <polygon className="deck-voice-wave" points={wave} />
        <circle className="deck-voice-arc" cx="100" cy="100" r="64" />
        <path d="M76 106h48" />
        <circle cx="100" cy="91" r="3" className="deck-voice-dot" />
      </svg>
      <span aria-live="polite">{t(`boxu.voice.${state}`)}</span>
    </div>
  );
}

export function LiveVoiceCore({
  busy,
  input,
  compact,
}: {
  busy: boolean;
  input: { recording: boolean; transcribing: boolean; level: number };
  compact: boolean;
}): React.JSX.Element {
  const [playback, setPlayback] = useState(speechPlaybackSnapshot());
  const [level, setLevel] = useState(0);
  const reduced = useReducedMotion();
  useEffect(
    () => subscribeSpeechPlayback(() => setPlayback(speechPlaybackSnapshot())),
    [],
  );
  useEffect(() => {
    if (playback.stage !== "playing" || reduced) return;
    const timer = setInterval(() => {
      if (!document.hidden) setLevel(speechOutputLevel());
    }, 80);
    return () => clearInterval(timer);
  }, [playback.stage, reduced]);
  const state = input.recording
    ? "listening"
    : input.transcribing || busy || playback.stage === "loading"
      ? "thinking"
      : playback.stage === "playing"
        ? "speaking"
        : "idle";
  return (
    <div className={compact ? "deck-voice-compact" : "deck-voice-full"}>
      <VoiceCore
        state={state}
        level={
          input.recording
            ? input.level
            : playback.stage === "playing"
              ? level
              : 0
        }
      />
    </div>
  );
}
