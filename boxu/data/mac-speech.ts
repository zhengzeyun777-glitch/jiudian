import { execFile } from "child_process";
import { mkdtemp, writeFile, readFile, rm } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { promisify } from "util";
import type { SynthesizedSpeech } from "../../src/shared/minimax-speech";

const run = promisify(execFile);
export async function synthesizeMacSpeech(
  text: string,
  signal: AbortSignal,
): Promise<SynthesizedSpeech> {
  if (process.platform !== "darwin")
    throw new Error("System speech requires macOS.");
  if (typeof text !== "string" || !text.trim() || text.length >= 10000)
    throw new Error("Speech requires 1–9999 characters.");
  const directory = await mkdtemp(join(tmpdir(), "boxu-speech-"));
  try {
    const input = join(directory, "text.txt");
    const aiff = join(directory, "speech.aiff");
    const wav = join(directory, "speech.wav");
    await writeFile(input, text, { mode: 0o600 });
    await run("/usr/bin/say", ["-f", input, "-o", aiff], {
      signal,
      timeout: 45000,
    });
    await run("/usr/bin/afconvert", ["-f", "WAVE", "-d", "LEI16", aiff, wav], {
      signal,
      timeout: 10000,
    });
    return {
      audio: new Uint8Array(await readFile(wav)),
      mimeType: "audio/wav",
    };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
