import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { api } from "./api";
import { detectLocale, formatMessage } from "./i18n";
import type {
  Locale,
  ProductItem,
  SettingsSnapshot,
  SparkInfo,
  TabId,
  TaskRecord,
  Theme,
} from "./types";
import { Sidebar } from "./components/Sidebar";
import { MissingCliView } from "./components/MissingCliView";
import { ProductsView } from "./components/ProductsView";
import { SettingsView } from "./components/SettingsView";
import { ActivityView } from "./components/ActivityView";
import { VersionsModal } from "./components/VersionsModal";
import { ConfirmModal } from "./components/ConfirmModal";
import { TaskBar } from "./components/TaskBar";
import { AboutModal } from "./components/AboutModal";
import { OnboardingView } from "./components/OnboardingView";

type ConfirmState =
  | { kind: "uninstall"; product: ProductItem }
  | { kind: "self-update"; version: string }
  | { kind: "self-install"; version: string }
  | { kind: "self-uninstall" };

function initialTheme(): Theme {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem("spark-gui-theme");
    if (saved === "dark" || saved === "light") return saved;
    if (window.matchMedia?.("(prefers-color-scheme: light)").matches) {
      return "light";
    }
  }
  return "dark";
}

function nowStamp(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [locale, setLocale] = useState<Locale>(detectLocale);
  const [onboarded, setOnboarded] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem("spark-gui-onboarded") === "1";
  });
  const [showAbout, setShowAbout] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("products");

  const [info, setInfo] = useState<SparkInfo | null>(null);
  const [checkingInfo, setCheckingInfo] = useState(true);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [cliVersion, setCliVersion] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [beta, setBeta] = useState(false);

  const [settings, setSettings] = useState<SettingsSnapshot | null>(null);
  const [logText, setLogText] = useState("");
  const [loadingSettings, setLoadingSettings] = useState(false);

  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [versionsProduct, setVersionsProduct] = useState<ProductItem | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const betaRef = useRef(beta);
  betaRef.current = beta;

  const t = (
    key: Parameters<typeof formatMessage>[1],
    vars?: Record<string, string | number>,
  ) => formatMessage(locale, key, vars);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("spark-gui-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
    window.localStorage.setItem("spark-gui-locale", locale);
  }, [locale]);

  const loadProducts = useCallback(async (useBeta: boolean, refresh: boolean) => {
    setLoadingProducts(true);
    try {
      const res = await api.listProducts(useBeta, refresh);
      setProducts(res.products);
      setWarnings(res.warnings);
      if (res.spark_version) {
        setCliVersion(res.spark_version);
      }
    } catch (err: unknown) {
      setGlobalError(String(err));
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const loadSettings = useCallback(async () => {
    setLoadingSettings(true);
    try {
      const [s, log] = await Promise.all([
        api.getSettings(),
        api.readAutorunLog().catch(() => ""),
      ]);
      setSettings(s);
      setLogText(log);
    } catch (err: unknown) {
      setGlobalError(String(err));
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  const reloadLog = useCallback(async () => {
    try {
      const log = await api.readAutorunLog();
      setLogText(log);
    } catch (err: unknown) {
      setGlobalError(String(err));
    }
  }, []);

  const checkCli = useCallback(async () => {
    setCheckingInfo(true);
    setGlobalError(null);
    try {
      const next = await api.getSparkInfo();
      setInfo(next);
      setCliVersion(next.version);
      if (next.found) {
        void loadProducts(betaRef.current, false);
        void loadSettings();
      }
    } finally {
      setCheckingInfo(false);
    }
  }, [loadProducts, loadSettings]);

  useEffect(() => {
    void checkCli();
  }, [checkCli]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowAbout(false);
        setVersionsProduct(null);
        setConfirmState(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | undefined;
    void api.onOpenAbout(() => {
      if (active) setShowAbout(true);
    }).then((fn) => {
      if (active) unlisten = fn;
      else fn();
    });
    return () => {
      active = false;
      unlisten?.();
    };
  }, []);

  useEffect(() => {
    const cleanups: Array<() => void> = [];
    let active = true;

    void api
      .onOutput((e) => {
        if (!active) return;
        setTasks((prev) =>
          prev.map((task) =>
            task.taskId === e.taskId
              ? {
                  ...task,
                  lines: [...task.lines.slice(-499), { stream: e.stream, line: e.line }],
                }
              : task,
          ),
        );
      })
      .then((fn) => {
        if (active) cleanups.push(fn);
        else fn();
      });

    void api
      .onTask((e) => {
        if (!active) return;
        setTasks((prev) => {
          const exists = prev.some((task) => task.taskId === e.taskId);
          if (!exists) {
            return [
              {
                taskId: e.taskId,
                label: e.label,
                state: e.state,
                exitCode: e.exitCode,
                error: e.error,
                startedAt: nowStamp(),
                endedAt: e.state === "running" ? null : nowStamp(),
                lines: [],
              },
              ...prev,
            ];
          }
          return prev.map((task) =>
            task.taskId === e.taskId
              ? {
                  ...task,
                  state: e.state,
                  exitCode: e.exitCode,
                  error: e.error,
                  endedAt: e.state === "running" ? task.endedAt : nowStamp(),
                }
              : task,
          );
        });

        if (e.state !== "running") {
          void api.getSparkInfo().then((next) => {
            if (!active) return;
            setInfo(next);
            if (next.found) {
              setCliVersion(next.version);
              void loadProducts(betaRef.current, true);
              void loadSettings();
            }
          });
        }
      })
      .then((fn) => {
        if (active) cleanups.push(fn);
        else fn();
      });

    return () => {
      active = false;
      cleanups.forEach((fn) => fn());
    };
  }, [loadProducts, loadSettings]);

  const runningTask = useMemo(
    () => tasks.find((task) => task.state === "running") ?? null,
    [tasks],
  );
  const busy = runningTask !== null;

  const updateCount = useMemo(
    () => products.filter((p) => p.status === "update_available").length,
    [products],
  );

  const runAction = async (fn: () => Promise<{ taskId: number; label: string }>) => {
    setGlobalError(null);
    try {
      const handle = await fn();
      setTasks((prev) => {
        if (prev.some((item) => item.taskId === handle.taskId)) return prev;
        return [
          {
            taskId: handle.taskId,
            label: handle.label,
            state: "running",
            exitCode: null,
            error: null,
            startedAt: nowStamp(),
            endedAt: null,
            lines: [],
          },
          ...prev,
        ];
      });
    } catch (err: unknown) {
      setGlobalError(String(err));
    }
  };

  const handleToggleBeta = () => {
    const next = !beta;
    setBeta(next);
    void loadProducts(next, false);
  };

  const handleInstall = (p: ProductItem) => {
    if (p.id === "spark-gui" && p.latest) {
      setConfirmState({ kind: "self-install", version: p.latest });
      return;
    }
    void runAction(() => api.installProduct(p.id, null, beta));
  };

  const handleUpdate = (p: ProductItem) => {
    if (p.id === "spark-gui" && p.latest) {
      setConfirmState({ kind: "self-update", version: p.latest });
      return;
    }
    void runAction(() => api.updateProducts([p.id], false, beta));
  };

  const handleUpdateAll = () => {
    const hasSelf = products.some(
      (p) => p.id === "spark-gui" && p.status === "update_available",
    );
    const ids = products
      .filter((p) => p.status === "update_available" && p.id !== "spark-gui")
      .map((p) => p.id);
    if (ids.length === 0) return;
    if (hasSelf) {
      void runAction(() => api.updateProducts(ids, false, beta));
    } else {
      void runAction(() => api.updateProducts([], true, beta));
    }
  };

  const handleInstallVersion = (p: ProductItem, version: string) => {
    setVersionsProduct(null);
    if (p.id === "spark-gui") {
      setConfirmState({ kind: "self-install", version });
      return;
    }
    void runAction(() => api.installProduct(p.id, version, false));
  };

  const handleUninstallClick = (p: ProductItem) => {
    if (p.id === "spark-gui") {
      setConfirmState({ kind: "self-uninstall" });
      return;
    }
    setConfirmState({ kind: "uninstall", product: p });
  };

  const handleConfirm = async () => {
    const current = confirmState;
    setConfirmState(null);
    if (!current) return;
    try {
      if (current.kind === "uninstall") {
        await runAction(() => api.uninstallProduct(current.product.id));
      } else if (current.kind === "self-update") {
        await api.selfUpdateGui(beta, null);
      } else if (current.kind === "self-install") {
        await api.selfUpdateGui(false, current.version);
      } else if (current.kind === "self-uninstall") {
        await api.selfUninstallGui();
      }
    } catch (err: unknown) {
      setGlobalError(String(err));
    }
  };

  const completeOnboarding = () => {
    window.localStorage.setItem("spark-gui-onboarded", "1");
    setOnboarded(true);
    void loadSettings();
    void loadProducts(betaRef.current, false);
  };

  if (!info) {
    return null;
  }

  if (!info.found) {
    return (
      <>
        <MissingCliView
          info={info}
          locale={locale}
          checking={checkingInfo}
          onRecheck={() => void checkCli()}
        />
        {showAbout && (
          <AboutModal
            info={info}
            cliVersion={cliVersion}
            locale={locale}
            onClose={() => setShowAbout(false)}
          />
        )}
      </>
    );
  }

  if (!onboarded) {
    return (
      <>
        <OnboardingView
          locale={locale}
          theme={theme}
          settings={settings}
          onChangeLocale={setLocale}
          onChangeTheme={setTheme}
          onComplete={completeOnboarding}
        />
        {showAbout && (
          <AboutModal
            info={info}
            cliVersion={cliVersion}
            locale={locale}
            onClose={() => setShowAbout(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        updateCount={updateCount}
        running={busy}
        info={info}
        cliVersion={cliVersion}
        locale={locale}
        onOpenAbout={() => setShowAbout(true)}
      />

      <div className="main-column">
        <main className="main-scroll">
          {globalError && (
            <div className="banner banner-danger">
              <div className="banner-content">
                <AlertCircle size={16} />
                <div className="banner-desc">
                  <strong>{t("errorPrefix")}:</strong> {globalError}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => setGlobalError(null)}
                aria-label={t("dismiss")}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {activeTab === "products" && (
            <ProductsView
              products={products}
              loading={loadingProducts}
              busy={busy}
              beta={beta}
              warnings={warnings}
              supportsJson={info.supports_json}
              cliFound={info.found}
              locale={locale}
              onToggleBeta={handleToggleBeta}
              onRefresh={() => void loadProducts(beta, true)}
              onInstall={handleInstall}
              onUpdate={handleUpdate}
              onUpdateAll={handleUpdateAll}
              onOpenVersions={setVersionsProduct}
              onUninstall={handleUninstallClick}
              onSelfUpdate={(version) => setConfirmState({ kind: "self-update", version })}
            />
          )}

          {activeTab === "settings" && (
            <SettingsView
              settings={settings}
              logText={logText}
              loading={loadingSettings}
              busy={busy}
              locale={locale}
              theme={theme}
              onChangeLocale={setLocale}
              onChangeTheme={setTheme}
              onOpenAbout={() => setShowAbout(true)}
              onRefresh={() => void loadSettings()}
              onReloadLog={() => void reloadLog()}
              onToggleAutorun={(next) => void runAction(() => api.setAutorun(next))}
              onToggleAutoupdate={(id, enabled, useBeta) =>
                void runAction(() => api.setAutoupdate(id, enabled, useBeta))
              }
            />
          )}

          {activeTab === "activity" && (
            <ActivityView
              tasks={tasks}
              locale={locale}
              onClear={() =>
                setTasks((prev) => prev.filter((task) => task.state === "running"))
              }
            />
          )}
        </main>

        {runningTask && activeTab !== "activity" && (
          <TaskBar
            task={runningTask}
            locale={locale}
            onOpenActivity={() => setActiveTab("activity")}
          />
        )}
      </div>

      {versionsProduct && (
        <VersionsModal
          product={versionsProduct}
          locale={locale}
          busy={busy}
          onClose={() => setVersionsProduct(null)}
          onInstallVersion={handleInstallVersion}
        />
      )}

      {confirmState && (
        <ConfirmModal
          locale={locale}
          danger={
            confirmState.kind === "uninstall" ||
            confirmState.kind === "self-uninstall"
          }
          title={
            confirmState.kind === "uninstall"
              ? confirmState.product.id === "spark"
                ? t("uninstallSparkTitle")
                : t("uninstallTitle", { name: confirmState.product.name })
              : confirmState.kind === "self-update"
                ? t("selfUpdateConfirmTitle", { version: confirmState.version })
                : confirmState.kind === "self-install"
                  ? t("selfInstallConfirmTitle", { version: confirmState.version })
                  : t("selfUninstallConfirmTitle")
          }
          body={
            confirmState.kind === "uninstall"
              ? confirmState.product.id === "spark"
                ? t("uninstallSparkBody")
                : t("uninstallBody")
              : confirmState.kind === "self-update"
                ? t("selfUpdateConfirmBody")
                : confirmState.kind === "self-install"
                  ? t("selfInstallConfirmBody", { version: confirmState.version })
                  : t("selfUninstallConfirmBody")
          }
          confirmLabel={
            confirmState.kind === "self-update"
              ? t("selfUpdateButton")
              : confirmState.kind === "self-install"
                ? t("versionsDowngradeWarn", { version: confirmState.version })
                : t("confirm")
          }
          onConfirm={() => void handleConfirm()}
          onCancel={() => setConfirmState(null)}
        />
      )}
      {showAbout && (
        <AboutModal
          info={info}
          cliVersion={cliVersion}
          locale={locale}
          onClose={() => setShowAbout(false)}
        />
      )}
    </div>
  );
}
