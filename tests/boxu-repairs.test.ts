import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { setLocale, t } from "../src/shared/i18n";
import { localizeDefinition } from "../src/shared/i18n/definitions";
import {
  DESKTOP_SLASH_COMMANDS,
  LOCAL_DESKTOP_SLASH_COMMANDS,
} from "../src/renderer/src/screens/Chat/slash/desktopCommands";
import { SLASH_COMMANDS } from "../src/renderer/src/screens/Chat/slashCommands";
const source = (file: string): string => readFileSync(file, "utf8");
it("L1 translates Chinese primary operations with counted tool summaries", () => {
  setLocale("zh-CN");
  for (const text of [
    "Pages & settings",
    "Tools & skills",
    "Microphone access was denied or is unavailable.",
    ...SLASH_COMMANDS.map((c) => c.description),
    ...DESKTOP_SLASH_COMMANDS.map((c) => c.description),
    ...LOCAL_DESKTOP_SLASH_COMMANDS.map((c) => c.description),
    "Manage scheduled tasks",
    "Gracefully restart the gateway after draining active runs",
  ])
    expect(localizeDefinition(text, "zh-CN")).toMatch(/[\u4e00-\u9fff]/);
  expect(t("chat.approval.once")).toBe("允许一次");
  expect(t("chat.toolsCalled", { count: 3 })).toBe("已调用 3 个工具");
  expect(t("chat.resultLines", { count: 5 })).toBe("5 行");
  expect(
    source("src/renderer/src/components/settings/SettingsModal.tsx"),
  ).toContain("brandName(locale)");
  setLocale("en");
});
it("N6 retains active-run pet mounting across pages and defaults only new installs off", () => {
  expect(source("src/renderer/src/screens/Layout/Layout.tsx")).toMatch(
    /\{activeRun && \(\s*<FloatingPet/,
  );
  expect(source("boxu/data/install.py")).toContain("  pet:");
});
it("L2 makes the compact voice core a horizontal row with a defined scroll boundary", () => {
  const css = source("boxu/ui/deck.css");
  const compact = css.match(
    /\.deck-voice-compact \.deck-voice \{([^}]+)\}/,
  )?.[1];
  expect(compact).toMatch(/display:\s*flex/);
  expect(compact).toMatch(/align-items:\s*center/);
  expect(css).toMatch(
    /\.deck-dialogue \.chat-body \{[^}]*padding-top:\s*16px/s,
  );
});
it("L3 documents retained in-place chat and mailbox reports", () => {
  const readme = source("boxu/docs/README.md");
  expect(readme).not.toContain("提交后跳到");
  expect(readme).not.toContain("最多五段");
  expect(readme).toContain("原地");
  expect(readme).toContain("主动汇报");
});

it("N4 does not call a complete zero-denominator comparison missing source data", () => {
  setLocale("zh-CN");
  expect(t("boxu.missingComparison")).toBe("暂无可比数值");
  setLocale("en");
});
