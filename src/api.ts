import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  AutoupdateChange,
  OutputEvent,
  ProductList,
  SettingsSnapshot,
  SparkInfo,
  TaskEvent,
  TaskHandle,
  VersionsResponse,
} from "./types";

export const api = {
  getSparkInfo: () => invoke<SparkInfo>("get_spark_info"),
  listProducts: (beta: boolean, refresh: boolean) =>
    invoke<ProductList>("list_products", { beta, refresh }),
  listVersions: (id: string, refresh = false) =>
    invoke<VersionsResponse>("list_versions", { id, refresh }),
  getSettings: () => invoke<SettingsSnapshot>("get_settings"),
  readAutorunLog: () => invoke<string>("read_autorun_log"),
  setAutorun: (on: boolean) => invoke<TaskHandle>("set_autorun", { on }),
  setAutoupdate: (id: string, enabled: boolean, beta: boolean) =>
    invoke<TaskHandle>("set_autoupdate", { id, enabled, beta }),
  applySettingsBatch: (autorun: boolean | null, updates: AutoupdateChange[]) =>
    invoke<void>("apply_settings_batch", { autorun, updates }),
  installProduct: (id: string, version: string | null, beta: boolean) =>
    invoke<TaskHandle>("install_product", { id, version, beta }),
  updateProducts: (ids: string[], all: boolean, beta: boolean) =>
    invoke<TaskHandle>("update_products", { ids, all, beta }),
  uninstallProduct: (id: string) =>
    invoke<TaskHandle>("uninstall_product", { id }),
  selfUpdateGui: (beta: boolean, version: string | null = null) =>
    invoke<void>("self_update_gui", { beta, version }),
  selfUninstallGui: () => invoke<void>("self_uninstall_gui"),
  onOutput: (handler: (e: OutputEvent) => void): Promise<UnlistenFn> =>
    listen<OutputEvent>("spark://output", (event) => handler(event.payload)),
  onTask: (handler: (e: TaskEvent) => void): Promise<UnlistenFn> =>
    listen<TaskEvent>("spark://task", (event) => handler(event.payload)),
  onOpenAbout: (handler: () => void): Promise<UnlistenFn> =>
    listen<void>("spark://open-about", () => handler()),
};
