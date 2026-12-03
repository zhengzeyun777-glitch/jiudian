import { describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";
import { minimatch } from "minimatch";
import { brand, brandName, canCheckForUpdates } from "../boxu/brand";
import {
  DEFAULT_DARK_THEME,
  DEFAULT_FONT,
  THEMES,
} from "../src/renderer/src/constants";
import { resources } from "../src/shared/i18n";
import en from "../boxu/ui/en";
import zh from "../boxu/ui/zh-CN";

function leafKeys(value: object, prefix = ""): string[] {
  return Object.entries(value).flatMap(([key, item]) =>
    typeof item === "object"
      ? leafKeys(item, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}
describe("Boxu brand and localization", () => {
  // @lat: [[boxu#Tests#Local fixtures stay out of packages]]
  it("ships the installer but excludes every local fake-model and orchestration fixture", () => {
    const require = createRequire(`${process.cwd()}/package.json`);
    const config = require("./boxu/electron-builder.cjs") as {
      files: string[];
    };
    const included = (path: string): boolean =>
      config.files.some(
        (pattern) => !pattern.startsWith("!") && minimatch(path, pattern),
      );
    expect(included("boxu/install.mjs")).toBe(true);
    for (const name of [
      "fake_model.py",
      "e2e_local.py",
      "e2e_ui.cts",
      "verify_local.py",
    ])
      expect(included(`boxu/tests/${name}`)).toBe(false);
  });
  // @lat: [[boxu#Tests#Brand and language contracts]]
  it("uses one brand source and never checks an empty or unsafe update feed", () => {
    expect(brandName("zh-CN")).toBe(brand.displayName["zh-CN"]);
    expect(brandName("en")).toBe(brand.displayName.en);
    expect(brandName("fr")).toBe(brand.displayName.en);
    expect(brand.appId).toBe("com.boxu.desktop");
    expect(canCheckForUpdates()).toBe(false);
    expect(canCheckForUpdates("")).toBe(false);
    expect(canCheckForUpdates("http://example.com")).toBe(false);
    expect(canCheckForUpdates("https://updates.example.com/")).toBe(true);
    expect(DEFAULT_DARK_THEME).toBe("deck");
    expect(DEFAULT_FONT).toBe("plex");
    expect(THEMES.some((t) => t.id === "dark")).toBe(true);
    expect(leafKeys(en)).toEqual(leafKeys(zh));
    expect(resources.en.translation.boxu).toBe(en);
    expect(resources["zh-CN"].translation.boxu).toBe(zh);
    for (const text of [...Object.values(en), ...Object.values(zh)]) {
      if (typeof text === "string") expect(text.length).toBeGreaterThan(0);
    }
  });
  it("never emits usage data even if legacy consent and build keys exist", async () => {
    localStorage.setItem("hermes-analytics-enabled", "true");
    vi.stubEnv("VITE_ANALYTICS_BASE_URL", "https://analytics.example.com");
    vi.stubEnv("VITE_ANALYTICS_API_KEY", "synthetic-non-secret");
    const fetch = vi.spyOn(globalThis, "fetch");
    const analytics = await import("../src/renderer/src/utils/analytics");
    analytics.initAnalytics();
    analytics.capture("test");
    expect(analytics.getAnalyticsConsent()).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockRestore();
    vi.unstubAllEnvs();
  });
});
