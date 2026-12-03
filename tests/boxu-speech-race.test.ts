import { it, expect, vi, afterEach } from "vitest";
afterEach(() => vi.unstubAllGlobals());
it("stopping while AudioContext resumes must not call play on the disposed audio", async () => {
  let resume!: () => void;
  const pending = new Promise<void>((r) => (resume = r));
  const play = vi.fn(async () => {}),
    pause = vi.fn();
  vi.stubGlobal(
    "Audio",
    class {
      play = play;
      pause = pause;
      onended = null;
      onerror = null;
    },
  );
  vi.stubGlobal(
    "AudioContext",
    class {
      destination = {};
      close = vi.fn(async () => {});
      resume = (): Promise<void> => pending;
      createAnalyser = (): {
        connect: ReturnType<typeof vi.fn>;
        fftSize: number;
      } => ({ connect: vi.fn(), fftSize: 0 });
      createMediaElementSource = (): { connect: ReturnType<typeof vi.fn> } => ({
        connect: vi.fn(),
      });
    },
  );
  URL.createObjectURL = vi.fn(() => "blob:review");
  URL.revokeObjectURL = vi.fn();
  Object.assign(window, {
    hermesAPI: {
      getProviderRequestTarget: vi.fn(async () => ({ mode: "local" })),
      synthesizeSpeech: vi.fn(async () => ({
        mimeType: "audio/wav",
        audio: [1],
      })),
      cancelSpeech: vi.fn(async () => {}),
    },
  });
  const m = await import("../src/renderer/src/screens/Chat/speech-playback");
  const started = m.startSpeechPlayback("old", "fixture", "review", "local");
  await vi.waitFor(() => expect(URL.createObjectURL).toHaveBeenCalled());
  m.stopSpeechPlayback();
  resume();
  await started;
  expect(m.speechPlaybackSnapshot().stage).toBe("idle");
  expect(play).not.toHaveBeenCalled();
});
