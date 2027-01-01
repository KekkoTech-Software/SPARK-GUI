import { ExternalLink, X } from "lucide-react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { formatMessage, formatReleaseDate } from "../i18n";
import type { Locale, SparkInfo } from "../types";
import { SparkMark } from "./SparkMark";

interface AboutModalProps {
  info: SparkInfo;
  cliVersion: string | null;
  locale: Locale;
  onClose: () => void;
}

export function AboutModal({
  info,
  cliVersion,
  locale,
  onClose,
}: AboutModalProps) {
  const t = (key: Parameters<typeof formatMessage>[1]) =>
    formatMessage(locale, key);

  const guiDate =
    formatReleaseDate(info.gui_version_date, locale) ?? t("aboutDateUnknown");
  const resolvedCliVersion = info.found ? (cliVersion ?? info.version) : null;
  const cliDate = info.found
    ? (formatReleaseDate(info.version_date, locale) ?? t("aboutDateUnknown"))
    : "—";

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal about-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t("aboutTitle")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{t("aboutTitle")}</h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label={t("close")}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body about-body">
          <div className="about-hero">
            <SparkMark size={72} />
            <h3 className="about-app-name">SPARK GUI</h3>
            <p className="about-subtitle">{t("appSubtitle")}</p>
          </div>

          <div className="about-rows">
            <div className="about-row">
              <span className="about-label">{t("aboutGuiVersion")}</span>
              <span className="about-value mono">{info.gui_version}</span>
            </div>
            <div className="about-row">
              <span className="about-label">{t("aboutReleaseDate")}</span>
              <span className="about-value">{guiDate}</span>
            </div>
            <div className="about-divider" />
            <div className="about-row">
              <span className="about-label">{t("aboutCliVersion")}</span>
              <span className="about-value mono">
                {resolvedCliVersion ?? t("aboutNotInstalled")}
              </span>
            </div>
            <div className="about-row">
              <span className="about-label">{t("aboutReleaseDate")}</span>
              <span className="about-value">{cliDate}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn about-link-btn"
            onClick={() => void openUrl("https://kekko.tech/spark")}
          >
            <span>{t("aboutOpenSite")}</span>
            <ExternalLink size={13} />
          </button>

          <div className="about-footer-meta">
            <div>{formatMessage(locale, "aboutCopyright", { year: new Date().getFullYear() })}</div>
            <div>{t("aboutLicense")}</div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {t("close")}
          </button>
        </div>
      </div>
    </div>
  );
}
