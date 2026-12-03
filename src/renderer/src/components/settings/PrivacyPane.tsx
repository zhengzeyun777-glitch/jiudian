import { useI18n } from "../useI18n";
import { Toggle } from "../common/Toggle";

/** Anonymous usage analytics consent. */
export default function PrivacyPane(): React.JSX.Element {
  const { t } = useI18n();

  return (
    <div className="settings-modal-pane">
      <div className="settings-field settings-toggle-row">
        <div className="settings-toggle-text">
          <div className="settings-toggle-title">
            {t("settings.analytics.label")}
          </div>
          <div className="settings-field-hint">
            {t("boxu.analyticsDisabled")}
          </div>
        </div>
        <Toggle
          checked={false}
          disabled
          label={t("settings.analytics.label")}
          onCheckedChange={() => {}}
        />
      </div>
    </div>
  );
}
