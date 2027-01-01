import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Download, RefreshCw, X } from "lucide-react";
import { api } from "../api";
import { formatMessage } from "../i18n";
import type { Locale, ProductItem, VersionsResponse } from "../types";

interface VersionsModalProps {
  product: ProductItem;
  locale: Locale;
  busy: boolean;
  onClose: () => void;
  onInstallVersion: (product: ProductItem, version: string) => void;
}

export function VersionsModal({
  product,
  locale,
  busy,
  onClose,
  onInstallVersion,
}: VersionsModalProps) {
  const [data, setData] = useState<VersionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPre, setShowPre] = useState(true);

  const t = (
    key: Parameters<typeof formatMessage>[1],
    vars?: Record<string, string | number>,
  ) => formatMessage(locale, key, vars);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .listVersions(product.id, false)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(String(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  const installedVersion = data?.installed ?? product.installed;
  const visible = useMemo(() => {
    const list = data?.versions ?? [];
    return showPre ? list : list.filter((v) => !v.prerelease);
  }, [data, showPre]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">
            {t("versionsTitle", { name: product.name })}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label={t("close")}
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <label className="toggle-pill">
            <button
              type="button"
              role="switch"
              aria-checked={showPre}
              className={`toggle ${showPre ? "on" : ""}`}
              onClick={() => setShowPre((prev) => !prev)}
            >
              <span className="toggle-thumb" />
            </button>
            <span>{t("versionsShowPre")}</span>
          </label>

          {loading ? (
            <div className="empty-state">
              <RefreshCw size={18} className="spin" />
              <span>{t("versionsLoading")}</span>
            </div>
          ) : error ? (
            <div className="banner banner-danger" style={{ marginTop: 14 }}>
              <div className="banner-content">
                <AlertCircle size={16} />
                <span className="banner-desc">{error}</span>
              </div>
            </div>
          ) : visible.length === 0 ? (
            <div className="empty-state">{t("versionsEmpty")}</div>
          ) : (
            <div className="version-list">
              {visible.map((entry) => {
                const isCurrent = installedVersion === entry.version;
                return (
                  <div className="version-item" key={entry.version}>
                    <div className="version-item-left">
                      <span className="mono" style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                        {entry.version}
                      </span>
                      <span
                        className={`version-tag ${entry.prerelease ? "tag-pre" : "tag-stable"}`}
                      >
                        {entry.prerelease ? t("versionsPre") : t("versionsStable")}
                      </span>
                      {isCurrent && (
                        <span className="version-tag tag-current">
                          {t("versionsCurrent")}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={busy || isCurrent}
                      onClick={() => onInstallVersion(product, entry.version)}
                    >
                      <Download size={12} />
                      <span>
                        {product.id === "spark-gui"
                          ? t("versionsDowngradeWarn", { version: entry.version })
                          : t("versionsInstall")}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>
            {t("close")}
          </button>
        </div>
      </div>
    </div>
  );
}
