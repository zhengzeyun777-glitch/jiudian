import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useHotelData } from "../boxu/ui/useHotelData";

// @lat: [[boxu#Tests#Shared data refresh]]
it("refreshes every view of the selected data target without refreshing another profile", async () => {
  let incomplete = false;
  const snapshot = vi.fn(async (_connection: string, profile: string) => ({
    status: incomplete && profile === "boxu-demo" ? "incomplete" : "ready",
  }));
  Object.defineProperty(window, "hermesAPI", {
    configurable: true,
    value: { hotelSnapshot: snapshot },
  });
  const deck = renderHook(() => useHotelData("local", "boxu-demo"));
  const bar = renderHook(() => useHotelData("local", "boxu-demo"));
  const other = renderHook(() => useHotelData("local", "another"));
  await waitFor(() => expect(bar.result.current.data?.status).toBe("ready"));
  await waitFor(() => expect(other.result.current.data?.status).toBe("ready"));
  snapshot.mockClear();
  incomplete = true;
  act(() => {
    deck.result.current.reload();
  });
  await waitFor(() =>
    expect(deck.result.current.data?.status).toBe("incomplete"),
  );
  await waitFor(() =>
    expect(bar.result.current.data?.status).toBe("incomplete"),
  );
  expect(snapshot.mock.calls).toEqual([
    ["local", "boxu-demo"],
    ["local", "boxu-demo"],
  ]);
  expect(other.result.current.data?.status).toBe("ready");
});
