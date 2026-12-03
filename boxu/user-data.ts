import { app } from "electron";
import { existsSync } from "fs";
import { join } from "path";
import { brand } from "./brand";

// Run before installer/config imports read userData. Reuse rather than copy live Chromium storage.
if (app?.getPath && app?.setPath) {
  const override = process.env.HERMES_DESKTOP_USER_DATA_DIR?.trim();
  const root = app.getPath("appData");
  const legacy = brand.legacyUserDataNames
    .map((name) => join(root, name))
    .find(existsSync);
  app.setPath("userData", override || legacy || join(root, brand.productName));
  app.name = brand.productName;
}
