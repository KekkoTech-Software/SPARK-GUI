import { AlertTriangle, Info, Moon, RefreshCw, Sun } from "lucide-react";
import { formatMessage } from "../i18n";
import type { Locale, SettingsSnapshot, Theme } from "../types";

interface SettingsViewProps {
  settings: SettingsSnapshot | null;
  logText: string;
  loading: boolean;
  busy: boolean;
  locale: Locale;
  theme: Theme;
  onChangeLocale: (next: Locale) => void;
  onChangeTheme: (next: Theme) => void;
  onOpenAbout: () => void;
  onRefresh: () => void;
  onReloadLog: () => void;
  onToggleAutorun: (next: boolean) => void;
  onToggleAutoupdate: (id: string, enabled: boolean, beta: boolean) => void;
}

export function SettingsView({
  settings,
  logText,
  loading,
  busy,
  locale,
  theme,
  onChangeLocale,
  onChangeTheme,
  onOpenAbout,
  onRefresh,
  onReloadLog,
  onToggleAutorun,
  onToggleAutoupdate,
}: SettingsViewProps) {
  const t = (
    key: Parameters<typeof formatMessage>[1],
    vars?: Record<string, string | number>,
  ) => formatMessage(locale, key, vars);

  return (
    <div>
      <header className="view-header">
        <div>
          <h1 className="view-title">{t("settingsTitle")}</h1>
          <p className="view-subtitle">{t("settingsSubtitle")}</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn" onClick={onOpenAbout}>
            <Info size={14} />
            <span>{t("aboutButton")}</span>
          </button>
          <button
            type="button"
            className="btn"
            onClick={onRefresh}
            disabled={loading || busy}
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            <span>{t("refresh")}</span>
          </button>
        </div>
      </header>

      <section className="section-block">
        <h2 className="section-heading">{t("appearanceTitle")}</h2>
        <p className="section-desc">{t("appearanceDesc")}</p>
        <div className="list-frame">
          <div className="setting-row">
            <div style={{ fontWeight: 600 }}>{t("languageLabel")}</div>
            <div className="segmented" role="group" aria-label={t("languageLabel")}>
              <button
                type="button"
                className={`seg-btn ${locale === "it" ? "active" : ""}`}
                onClick={() => onChangeLocale("it")}
              >
                Italiano
              </button>
              <button
                type="button"
                className={`seg-btn ${locale === "en" ? "active" : ""}`}
                onClick={() => onChangeLocale("en")}
              >
                English
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div style={{ fontWeight: 600 }}>{t("themeLabel")}</div>
            <div className="segmented" role="group" aria-label={t("themeLabel")}>
              <button
                type="button"
                className={`seg-btn ${theme === "dark" ? "active" : ""}`}
                onClick={() => onChangeTheme("dark")}
              >
                <Moon size={13} />
                <span>{t("themeDark")}</span>
              </button>
              <button
                type="button"
                className={`seg-btn ${theme === "light" ? "active" : ""}`}
                onClick={() => onChangeTheme("light")}
              >
                <Sun size={13} />
                <span>{t("themeLight")}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {!settings ? (
        <div className="list-frame">
          <div className="empty-state">
            <RefreshCw size={18} className="spin" />
          </div>
        </div>
      ) : (
        <>
          <section className="section-block">
            <div className="list-frame">
              <div className="setting-row">
                <div>
                  <div style={{ fontWeight: 600 }}>{t("autorunTitle")}</div>
                  <div className="banner-desc">
                    {t("autorunDesc", { minutes: settings.interval_minutes })}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.autorun}
                  className={`toggle ${settings.autorun ? "on" : ""}`}
                  disabled={busy}
                  onClick={() => onToggleAutorun(!settings.autorun)}
                >
                  <span className="toggle-thumb" />
                </button>
              </div>
            </div>
          </section>

          <section className="section-block">
            <h2 className="section-heading">{t("autoupdateTitle")}</h2>
            <p className="section-desc">{t("autoupdateDesc")}</p>
            <div className="list-frame">
              {settings.products.map((p) => (
                <div className="setting-row" key={p.id}>
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {p.name}{" "}
                      <span className="product-id mono" style={{ marginLeft: 6 }}>
                        {p.id}
                      </span>
                    </div>
                    {p.takes_password && (
                      <div className="password-note">
                        <AlertTriangle size={12} />
                        <span>{t("passwordNote")}</span>
                      </div>
                    )}
                  </div>
                  <div className="setting-controls">
                    <label className="toggle-pill">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={p.beta}
                        className={`toggle ${p.beta ? "on" : ""}`}
                        disabled={busy || !p.autoupdate}
                        onClick={() => onToggleAutoupdate(p.id, true, !p.beta)}
                      >
                        <span className="toggle-thumb" />
                      </button>
                      <span>{t("autoupdateBetaLabel")}</span>
                    </label>
                    <label className="toggle-pill">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={p.autoupdate}
                        className={`toggle ${p.autoupdate ? "on" : ""}`}
                        disabled={busy}
                        onClick={() =>
                          onToggleAutoupdate(p.id, !p.autoupdate, p.beta)
                        }
                      >
                        <span className="toggle-thumb" />
                      </button>
                      <span>{t("autoupdateLabel")}</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="section-block">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 8,
              }}
            >
              <div>
                <h2 className="section-heading" style={{ margin: 0 }}>
                  {t("logTitle")}
                </h2>
                <div className="product-id mono">{settings.log_path}</div>
              </div>
              <button type="button" className="btn btn-sm" onClick={onReloadLog}>
                <RefreshCw size={12} />
                <span>{t("logRefresh")}</span>
              </button>
            </div>
            <div className="log-box">{logText.trim() || t("logEmpty")}</div>
          </section>
        </>
      )}
    </div>
  );
}
