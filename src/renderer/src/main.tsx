import { brand } from "../../../boxu/brand";
import "./assets/main.css";
import "../../../boxu/ui/deck.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { I18nProvider } from "./components/I18nProvider";
import { initAnalytics } from "./utils/analytics";

// Initialize analytics (privacy-first, only if user consented and key is configured)
document.title = brand.productName;
initAnalytics();
document.addEventListener("visibilitychange", () => {
  document.documentElement.dataset.hidden = String(document.hidden);
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
);
