import { ipcMain } from "electron";
import hotelScript from "./hotel.py?asset&asarUnpack";
import { execFile } from "child_process";
import { existsSync } from "fs";
import { join } from "path";
import { promisify } from "util";
import { HERMES_PYTHON } from "../../src/main/installer";
import { profileHome, isValidProfileName } from "../../src/main/utils";
import { getConnectionConfig } from "../../src/main/config";
import type { HotelSnapshot } from "./types";

const runFile = promisify(execFile);
export async function hotelSnapshot(
  connectionId: unknown,
  profile: unknown,
): Promise<HotelSnapshot> {
  if (typeof connectionId !== "string" || !isValidProfileName(profile))
    throw new Error("Invalid hotel data target");
  const target = getConnectionConfig(connectionId);
  const revision = JSON.stringify(target);
  if (target.mode !== "local") return { status: "unavailable" };
  const config = join(profileHome(profile), "boxu-data", "hotel.json");
  if (!existsSync(config)) return { status: "missing" };
  try {
    const { stdout } = await runFile(
      HERMES_PYTHON,
      ["-I", hotelScript, "--config", config, "--snapshot"],
      {
        timeout: 20000,
        maxBuffer: 1024 * 1024,
        windowsHide: true,
      },
    );
    // Recheck the captured target after subprocess completion; never attach local data to a remote page.
    if (JSON.stringify(getConnectionConfig(connectionId)) !== revision)
      return { status: "unavailable" };
    return JSON.parse(stdout) as HotelSnapshot;
  } catch {
    // Raw database paths and subprocess stderr stay out of the product UI.
    return { status: "error" };
  }
}
export function registerHotelData(): void {
  ipcMain.handle(
    "boxu-hotel-snapshot",
    (_event, connectionId: unknown, profile: unknown) =>
      hotelSnapshot(connectionId, profile),
  );
}
