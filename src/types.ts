export interface SparkInfo {
  found: boolean;
  path: string | null;
  version: string | null;
  version_date: string | null;
  supports_json: boolean;
  os: string;
  arch: string;
  gui_version: string;
  gui_version_date: string;
}

export interface AutoupdateChange {
  id: string;
  enabled: boolean;
  beta: boolean;
}

export type ProductStatus =
  | "up_to_date"
  | "update_available"
  | "not_installed"
  | "error";

export interface ProductItem {
  id: string;
  name: string;
  type: "app" | "crate" | "spark" | string;
  source: string;
  installed: string | null;
  latest: string | null;
  status: ProductStatus | string;
  error: string | null;
}

export interface ProductList {
  spark_version: string | null;
  beta: boolean;
  products: ProductItem[];
  used_json: boolean;
  warnings: string[];
}

export interface VersionEntry {
  version: string;
  prerelease: boolean;
}

export interface VersionsResponse {
  id: string;
  name: string;
  installed: string | null;
  versions: VersionEntry[];
  used_json: boolean;
}

export interface ProductSetting {
  id: string;
  name: string;
  autoupdate: boolean;
  beta: boolean;
  takes_password: boolean;
}

export interface SettingsSnapshot {
  autorun: boolean;
  interval_minutes: number;
  log_path: string;
  log_exists: boolean;
  products: ProductSetting[];
  used_json: boolean;
}

export interface TaskHandle {
  taskId: number;
  label: string;
}

export interface OutputEvent {
  taskId: number;
  stream: "stdout" | "stderr";
  line: string;
}

export interface TaskEvent {
  taskId: number;
  label: string;
  state: "running" | "success" | "error";
  exitCode: number | null;
  error: string | null;
}

export interface LogLine {
  stream: "stdout" | "stderr";
  line: string;
}

export interface TaskRecord {
  taskId: number;
  label: string;
  state: "running" | "success" | "error";
  exitCode: number | null;
  error: string | null;
  startedAt: string;
  endedAt: string | null;
  lines: LogLine[];
}

export type TabId = "products" | "settings" | "activity";
export type Theme = "dark" | "light";
export type Locale = "en" | "it";
