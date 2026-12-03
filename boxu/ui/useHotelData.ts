import { useEffect, useState } from "react";
import type { HotelSnapshot } from "../data/types";

export function useHotelData(
  connectionId: string,
  profile: string,
): { data: HotelSnapshot | null; reload: () => void } {
  const [scope, setScope] = useState<{
    key: string;
    data: HotelSnapshot;
  } | null>(null);
  const [revision, setRevision] = useState(0);
  const key = JSON.stringify([connectionId, profile]);
  useEffect(() => {
    const refresh = (event: Event): void => {
      if ((event as CustomEvent<string>).detail === key)
        setRevision((n) => n + 1);
    };
    window.addEventListener("boxu-hotel-refresh", refresh);
    return () => window.removeEventListener("boxu-hotel-refresh", refresh);
  }, [key]);
  useEffect(() => {
    let cancelled = false;
    if (!window.hermesAPI.hotelSnapshot) return;
    void window.hermesAPI
      .hotelSnapshot(connectionId, profile)
      .then((data) => {
        if (!cancelled) setScope({ key, data });
      })
      .catch(() => {
        if (!cancelled) setScope({ key, data: { status: "error" } });
      });
    return () => {
      cancelled = true;
    };
  }, [connectionId, profile, key, revision]);
  return {
    data: scope?.key === key ? scope.data : null,
    reload: () =>
      window.dispatchEvent(
        new CustomEvent("boxu-hotel-refresh", { detail: key }),
      ),
  };
}
