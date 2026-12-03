const { readFileSync } = process.getBuiltinModule("node:fs");
const { join } = process.getBuiltinModule("node:path");
const brand = JSON.parse(readFileSync(join(__dirname, "brand.json"), "utf8"));
module.exports = {
  extends: join(__dirname, "../electron-builder.yml"),
  appId: brand.appId,
  productName: brand.productName,
  files: [
    "out/**/*",
    "resources/**/*",
    "boxu/data/**/*.py",
    "boxu/data/*.json",
    "boxu/assets/**/*",
    "boxu/docs/**/*",
    "boxu/brand.json",
    "boxu/install.mjs",
    "package.json",
    "LICENSE",
    "ATTRIBUTION.md",
    "!**/{.env,.env.*,.npmrc}",
  ],
  asarUnpack: [
    "resources/**",
    "out/main/**/*.py",
    "boxu/data/**",
    "boxu/assets/**",
    "node_modules/better-sqlite3/prebuilds/*.node",
  ],
  mac: {
    executableName: brand.productName,
    icon: brand.icons.mac,
    extendInfo: {
      CFBundleDisplayName:
        brand.displayName["zh-CN"] + " · " + brand.displayName.en,
      NSLocationUsageDescription:
        brand.productName + " uses your location for the optional World map.",
      NSLocationWhenInUseUsageDescription:
        brand.productName + " uses your location for the optional World map.",
    },
  },
  publish: brand.updateSource
    ? { provider: "generic", url: brand.updateSource }
    : null,
};
