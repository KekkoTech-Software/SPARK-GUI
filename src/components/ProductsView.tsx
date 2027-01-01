import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Download,
  History,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { formatMessage } from "../i18n";
import type { Locale, ProductItem } from "../types";

type FilterMode = "all" | "installed" | "updates";

interface ProductsViewProps {
  products: ProductItem[];
  loading: boolean;
  busy: boolean;
  beta: boolean;
  warnings: string[];
  supportsJson: boolean;
  cliFound: boolean;
  locale: Locale;
  onToggleBeta: () => void;
  onRefresh: () => void;
  onInstall: (product: ProductItem) => void;
  onUpdate: (product: ProductItem) => void;
  onUpdateAll: () => void;
  onOpenVersions: (product: ProductItem) => void;
  onUninstall: (product: ProductItem) => void;
  onSelfUpdate: (version: string) => void;
}

export function ProductsView({
  products,
  loading,
  busy,
  beta,
  warnings,
  supportsJson,
  cliFound,
  locale,
  onToggleBeta,
  onRefresh,
  onInstall,
  onUpdate,
  onUpdateAll,
  onOpenVersions,
  onUninstall,
  onSelfUpdate,
}: ProductsViewProps) {
  const [filter, setFilter] = useState<FilterMode>("all");
  const t = (
    key: Parameters<typeof formatMessage>[1],
    vars?: Record<string, string | number>,
  ) => formatMessage(locale, key, vars);

  const installedCount = useMemo(
    () => products.filter((p) => p.installed !== null).length,
    [products],
  );
  const updateProducts = useMemo(
    () => products.filter((p) => p.status === "update_available"),
    [products],
  );
  const nonSelfUpdates = useMemo(
    () => updateProducts.filter((p) => p.id !== "spark-gui"),
    [updateProducts],
  );
  const selfGuiProduct = useMemo(
    () =>
      products.find(
        (p) => p.id === "spark-gui" && p.status === "update_available" && p.latest,
      ),
    [products],
  );
  const sparkProduct = useMemo(
    () => products.find((p) => p.id === "spark"),
    [products],
  );

  const filtered = useMemo(() => {
    if (filter === "installed") return products.filter((p) => p.installed !== null);
    if (filter === "updates") {
      return products.filter((p) => p.status === "update_available");
    }
    return products;
  }, [filter, products]);

  const kindLabel = (kind: string) => {
    if (kind === "spark") return t("kindSpark");
    if (kind === "crate") return t("kindCrate");
    return t("kindApp");
  };

  const renderStatus = (p: ProductItem) => {
    switch (p.status) {
      case "up_to_date":
        return (
          <span className="status-pill status-up_to_date">
            <CheckCircle2 size={13} />
            {t("statusUpToDate")}
          </span>
        );
      case "update_available":
        return (
          <span className="status-pill status-update_available">
            <AlertTriangle size={13} />
            {t("statusUpdateAvailable")}
          </span>
        );
      case "error":
        return (
          <span className="status-pill status-error" title={p.error ?? undefined}>
            <AlertCircle size={13} />
            {t("statusError")}
          </span>
        );
      default:
        return (
          <span className="status-pill status-not_installed">
            <Circle size={12} />
            {t("statusNotInstalled")}
          </span>
        );
    }
  };

  return (
    <div>
      <header className="view-header">
        <div>
          <h1 className="view-title">{t("productsTitle")}</h1>
          <p className="view-subtitle">{t("productsSubtitle")}</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn"
            onClick={onRefresh}
            disabled={loading || busy}
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            <span>{loading ? t("refreshing") : t("refresh")}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onUpdateAll}
            disabled={busy || loading || nonSelfUpdates.length === 0}
          >
            <Download size={14} />
            <span>
              {t("updateAll")}
              {nonSelfUpdates.length > 0 ? ` (${nonSelfUpdates.length})` : ""}
            </span>
          </button>
        </div>
      </header>

      {cliFound && !supportsJson && (
        <div className="banner banner-warning">
          <div className="banner-content">
            <AlertTriangle size={16} />
            <div className="banner-desc">{t("legacyCliBanner")}</div>
          </div>
          {sparkProduct && sparkProduct.status === "update_available" && (
            <button
              type="button"
              className="btn btn-sm"
              disabled={busy}
              onClick={() => onUpdate(sparkProduct)}
            >
              {t("legacyCliAction")}
            </button>
          )}
        </div>
      )}

      {selfGuiProduct && selfGuiProduct.latest && (
        <div className="banner banner-accent">
          <div className="banner-content">
            <Download size={17} style={{ color: "var(--accent)" }} />
            <div>
              <div className="banner-title">{t("selfUpdateTitle")}</div>
              <div className="banner-desc">
                {t("selfUpdateDesc", { version: selfGuiProduct.latest })}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={busy}
            onClick={() => onSelfUpdate(selfGuiProduct.latest!)}
          >
            {t("selfUpdateButton")}
          </button>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="banner banner-danger">
          <div className="banner-content">
            <AlertCircle size={16} />
            <div className="banner-desc">{warnings.join(" · ")}</div>
          </div>
        </div>
      )}

      <div className="toolbar">
        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={filter === "all"}
            className={`seg-btn ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            <span>{t("filterAll")}</span>
            <span className="seg-count">{products.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "installed"}
            className={`seg-btn ${filter === "installed" ? "active" : ""}`}
            onClick={() => setFilter("installed")}
          >
            <span>{t("filterInstalled")}</span>
            <span className="seg-count">{installedCount}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "updates"}
            className={`seg-btn ${filter === "updates" ? "active" : ""}`}
            onClick={() => setFilter("updates")}
          >
            <span>{t("filterUpdates")}</span>
            <span className="seg-count">{updateProducts.length}</span>
          </button>
        </div>

        <label className="toggle-pill">
          <button
            type="button"
            role="switch"
            aria-checked={beta}
            className={`toggle ${beta ? "on" : ""}`}
            onClick={onToggleBeta}
            disabled={loading}
          >
            <span className="toggle-thumb" />
          </button>
          <span>{t("betaToggle")}</span>
        </label>
      </div>

      <div className="list-frame">
        {loading && products.length === 0 ? (
          <div className="empty-state">
            <RefreshCw size={20} className="spin" />
            <span>{t("loadingProducts")}</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">{t("emptyFiltered")}</div>
        ) : (
          filtered.map((p) => (
            <div className="product-row" key={p.id}>
              <div className="product-info">
                <div className="product-title-line">
                  <span className="product-name">{p.name}</span>
                  <span className="kind-tag">{kindLabel(p.type)}</span>
                  {renderStatus(p)}
                </div>
                <div className="product-meta-line">
                  <span className="product-id mono">{p.id}</span>
                  <span className="meta-sep" aria-hidden="true">·</span>
                  <div className="product-versions mono">
                    <span className={p.installed ? "" : "version-muted"}>
                      {p.installed ?? "—"}
                    </span>
                    {p.status === "update_available" && p.latest ? (
                      <>
                        <ArrowRight size={13} style={{ color: "var(--text-muted)" }} />
                        <span className="version-new">{p.latest}</span>
                      </>
                    ) : p.installed === null && p.latest ? (
                      <span className="version-muted">({p.latest})</span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="product-actions">
                {p.installed === null && p.status !== "error" && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busy}
                    onClick={() => onInstall(p)}
                  >
                    <Download size={13} />
                    <span>{t("actionInstall")}</span>
                  </button>
                )}

                {p.status === "update_available" && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busy}
                    onClick={() => onUpdate(p)}
                  >
                    <Download size={13} />
                    <span>
                      {p.id === "spark-gui" ? t("selfUpdateButton") : t("actionUpdate")}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={busy}
                  onClick={() => onOpenVersions(p)}
                  title={t("actionVersions")}
                >
                  <History size={13} />
                  <span>{t("actionVersions")}</span>
                </button>

                {p.installed !== null && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-icon"
                    disabled={busy}
                    onClick={() => onUninstall(p)}
                    title={t("actionUninstall")}
                    aria-label={`${t("actionUninstall")} ${p.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
