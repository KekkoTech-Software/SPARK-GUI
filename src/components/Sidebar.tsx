import { ExternalLink, Globe, Moon, Package, Settings, Sun, Terminal } from "lucide-react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { formatMessage } from "../i18n";
import type { Locale, SparkInfo, TabId, Theme } from "../types";
import { SparkMark } from "./SparkMark";

interface SidebarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  updateCount: number;
  running: boolean;
  info: SparkInfo;
  cliVersion: string | null;
  theme: Theme;
  onToggleTheme: () => void;
  locale: Locale;
  onToggleLocale: () => void;
}

export function Sidebar({
  activeTab,
  onTabChange,
  updateCount,
  running,
  info,
  cliVersion,
  theme,
  onToggleTheme,
  locale,
  onToggleLocale,
}: SidebarProps) {
  const t = (key: Parameters<typeof formatMessage>[1]) => formatMessage(locale, key);

  return (
    <aside className="sidebar">
      <div>
        <div className="brand">
          <SparkMark size={34} />
          <div className="brand-text">
            <span className="brand-name">SPARK</span>
            <span className="brand-sub">{t("appSubtitle")}</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="Primary">
          <button
            type="button"
            className={`nav-item ${activeTab === "products" ? "active" : ""}`}
            onClick={() => onTabChange("products")}
          >
            <span className="nav-item-left">
              <Package size={16} />
              <span>{t("navProducts")}</span>
            </span>
            {updateCount > 0 && <span className="nav-badge">{updateCount}</span>}
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => onTabChange("settings")}
          >
            <span className="nav-item-left">
              <Settings size={16} />
              <span>{t("navSettings")}</span>
            </span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === "activity" ? "active" : ""}`}
            onClick={() => onTabChange("activity")}
          >
            <span className="nav-item-left">
              <Terminal size={16} />
              <span>{t("navActivity")}</span>
            </span>
            {running && <span className="live-dot" aria-label="Running" />}
          </button>
        </nav>
      </div>

      <div className="sidebar-footer">
        <div className="version-pills">
          <div className="version-row">
            <span>{t("guiLabel")}</span>
            <span className="mono">{info.gui_version}</span>
          </div>
          <div className="version-row">
            <span>{t("cliLabel")}</span>
            <span className="mono">{cliVersion ?? info.version ?? "—"}</span>
          </div>
        </div>

        <div className="footer-controls">
          <button type="button" className="chip-btn" onClick={onToggleTheme}>
            {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
            <span>{theme === "dark" ? t("themeLight") : t("themeDark")}</span>
          </button>
          <button type="button" className="chip-btn" onClick={onToggleLocale}>
            <Globe size={13} />
            <span>{locale.toUpperCase()}</span>
          </button>
        </div>

        <button
          type="button"
          className="site-link"
          onClick={() => void openUrl("https://kekko.tech/spark")}
        >
          <span>{t("visitWebsite")}</span>
          <ExternalLink size={11} />
        </button>
      </div>
    </aside>
  );
}
