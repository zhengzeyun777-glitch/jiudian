import { useCallback, useEffect, useRef, useState } from "react";
import type { MailRequest, MailState } from "../mail/types";
export function useMailbox(
  connectionId: string,
  profile: string,
): {
  state: MailState | null;
  error: string;
  busy: boolean;
  act: (request: MailRequest) => Promise<void>;
} {
  const [loaded, setLoaded] = useState<{
    key: string;
    state: MailState;
  } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const key = JSON.stringify([connectionId, profile]);
  const current = useRef(key);
  current.current = key;
  const generation = useRef(0);
  const act = useCallback(
    async (request: MailRequest): Promise<void> => {
      const id = ++generation.current;
      setBusy(true);
      setError("");
      try {
        const state = await window.hermesAPI.boxuMail?.(
          connectionId,
          profile,
          request,
        );
        if (current.current === key && id === generation.current && state)
          setLoaded({ key, state });
      } catch {
        if (current.current === key && id === generation.current)
          setError("mailError");
      } finally {
        if (current.current === key && id === generation.current)
          setBusy(false);
      }
    },
    [connectionId, profile, key],
  );
  useEffect(() => {
    void act({ action: "status" });
    const timer = setInterval(() => {
      if (!document.hidden) void act({ action: "status" });
    }, 60000);
    return () => {
      clearInterval(timer);
    };
  }, [act]);
  return { state: loaded?.key === key ? loaded.state : null, error, busy, act };
}
