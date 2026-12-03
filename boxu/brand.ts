import config from "./brand.json";

export const brand = config;
export function canCheckForUpdates(
  source: string = brand.updateSource,
): boolean {
  if (!source) return false;
  try {
    return new URL(source).protocol === "https:";
  } catch {
    return false;
  }
}
export function brandName(locale: string): string {
  return locale === "zh-CN" ? brand.displayName["zh-CN"] : brand.displayName.en;
}
