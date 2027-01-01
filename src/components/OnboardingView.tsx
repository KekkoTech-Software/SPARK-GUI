import { useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, Check, Moon, RefreshCw, Sun } from "lucide-react";
import { api } from "../api";
import { formatMessage } from "../i18n";
import type {
  AutoupdateChange,
  Locale,
  ProductSetting,
  SettingsSnapshot,
  Theme,
} from "../types";
import { SparkMark } from "./SparkMark";

interface OnboardingViewProps {
  locale: Locale;
  theme: Theme;
  settings: SettingsSnapshot | null;
  onChangeLocale: (next: Locale) => void;
  onChangeTheme: (next: Theme) => void;
  onComplete: () => void;
}

export function OnboardingView({
  locale,
  theme,
  settings,
  onChangeLocale,
  onChangeTheme,
  onComplete,
}: OnboardingViewProps) {
  const [autorun, setAutorun] = useState(settings?.autorun ?? false);
  const [draftProducts, setDraftProducts] = useState<ProductSetting[]>(
    settings?.products ?? [],
  );
  const [initializedFromSettings, setInitializedFromSettings] = useState(
    settings !== null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (settings && !initializedFromSettings) {
      setAutorun(settings.autorun);
      setDraftProducts(settings.products);
      setInitializedFromSettings(true);
    }
  }, [settings, initializedFromSettings]);

  const t = (
    key: Parameters<typeof formatMessage>[1],
    vars?: Record<string, string | number>,
  ) => formatMessage(locale, key, vars);

  const toggleProductAuto = (id: string) => {
    setDraftProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, autoupdate: !p.autoupdate } : p)),
    );
  };

  const toggleProductBeta = (id: string) => {
    setDraftProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, beta: !p.beta } : p)),
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const autorunChange =
        settings === null
          ? autorun
            ? true
            : null
          : settings.autorun !== autorun
            ? autorun
            : null;
      const updates: AutoupdateChange[] = [];
      for (const p of draftProducts) {
        const orig = settings?.products.find((x) => x.id === p.id);
        if (!orig || orig.autoupdate !== p.autoupdate || orig.beta !== p.beta) {
          updates.push({ id: p.id, enabled: p.autoupdate, beta: p.beta });
        }
      }
      if (autorunChange !== null || updates.length > 0) {
        await api.applySettingsBatch(autorunChange, updates);
      }
      onComplete();
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  };

  const intervalMinutes = settings?.interval_minutes ?? 30;

  return (
    <div className="onboarding-screen">
      <div className="onboarding-container">
        <header className="onboarding-header">
          <SparkMark size={64} />
          <h1>{t("onboardingTitle")}</h1>
          <p>{t("onboardingSubtitle")}</p>
        </header>

        {error && (
          <div className="banner banner-danger">
            <div className="banner-content">
              <AlertCircle size={16} />
              <div className="banner-desc">{error}</div>
            </div>
          </div>
        )}

        <section className="onboarding-section">
          <h2 className="onboarding-section-title">
            {t("onboardingLanguageTitle")}
          </h2>
          <div className="choice-grid">
            <button
              type="button"
              className={`choice-card ${locale === "it" ? "selected" : ""}`}
              onClick={() => onChangeLocale("it")}
            >
              <div className="choice-card-top">
                <span className="choice-flag">IT</span>
                {locale === "it" && (
                  <span className="choice-check">
                    <Check size={14} />
                  </span>
                )}
              </div>
              <div className="choice-title">Italiano</div>
              <div className="choice-meta">Interfaccia in italiano</div>
            </button>

            <button
              type="button"
              className={`choice-card ${locale === "en" ? "selected" : ""}`}
              onClick={() => onChangeLocale("en")}
            >
              <div className="choice-card-top">
                <span className="choice-flag">EN</span>
                {locale === "en" && (
                  <span className="choice-check">
                    <Check size={14} />
                  </span>
                )}
              </div>
              <div className="choice-title">English</div>
              <div className="choice-meta">Interface in English</div>
            </button>
          </div>
        </section>

        <section className="onboarding-section">
          <h2 className="onboarding-section-title">
            {t("onboardingThemeTitle")}
          </h2>
          <div className="choice-grid">
            <button
              type="button"
              className={`choice-card ${theme === "dark" ? "selected" : ""}`}
              onClick={() => onChangeTheme("dark")}
            >
              <div className="theme-preview theme-preview-dark" aria-hidden="true">
                <div className="tp-sidebar" />
                <div className="tp-body">
                  <div className="tp-bar tp-accent" />
                  <div className="tp-bar" />
                  <div className="tp-bar short" />
                </div>
              </div>
              <div className="choice-card-bottom">
                <span className="choice-inline">
                  <Moon size={16} />
                  <span className="choice-title">{t("themeDark")}</span>
                </span>
                {theme === "dark" && (
                  <span className="choice-check">
                    <Check size={14} />
                  </span>
                )}
              </div>
            </button>

            <button
              type="button"
              className={`choice-card ${theme === "light" ? "selected" : ""}`}
              onClick={() => onChangeTheme("light")}
            >
              <div className="theme-preview theme-preview-light" aria-hidden="true">
                <div className="tp-sidebar" />
                <div className="tp-body">
                  <div className="tp-bar tp-accent" />
                  <div className="tp-bar" />
                  <div className="tp-bar short" />
                </div>
              </div>
              <div className="choice-card-bottom">
                <span className="choice-inline">
                  <Sun size={16} />
                  <span className="choice-title">{t("themeLight")}</span>
                </span>
                {theme === "light" && (
                  <span className="choice-check">
                    <Check size={14} />
                  </span>
                )}
              </div>
            </button>
          </div>
        </section>

        <section className="onboarding-section">
          <h2 className="onboarding-section-title">
            {t("onboardingUpdatesTitle")}
          </h2>
          <p className="onboarding-section-desc">
            {t("onboardingUpdatesDesc", { minutes: intervalMinutes })}
          </p>

          <div className="list-frame">
            <div className="setting-row">
              <div>
                <div style={{ fontWeight: 600 }}>{t("autorunTitle")}</div>
                <div className="banner-desc">
                  {t("autorunDesc", { minutes: intervalMinutes })}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autorun}
                className={`toggle ${autorun ? "on" : ""}`}
                disabled={saving}
                onClick={() => setAutorun((prev) => !prev)}
              >
                <span className="toggle-thumb" />
              </button>
            </div>

            {!settings ? (
              <div className="empty-state" style={{ padding: 24 }}>
                <RefreshCw size={16} className="spin" />
              </div>
            ) : (
              draftProducts.map((p) => (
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
                        disabled={saving || !p.autoupdate}
                        onClick={() => toggleProductBeta(p.id)}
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
                        disabled={saving}
                        onClick={() => toggleProductAuto(p.id)}
                      >
                        <span className="toggle-thumb" />
                      </button>
                      <span>{t("autoupdateLabel")}</span>
                    </label>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <footer className="onboarding-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onComplete}
            disabled={saving}
          >
            {t("onboardingSkip")}
          </button>
          <button
            type="button"
            className="btn btn-primary onboarding-cta"
            onClick={() => void handleSave()}
            disabled={saving}
          >
            {saving && <RefreshCw size={14} className="spin" />}
            <span>{saving ? t("onboardingSaving") : t("onboardingStart")}</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
