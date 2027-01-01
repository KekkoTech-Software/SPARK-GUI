import { useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { formatMessage } from "../i18n";
import type { Locale, SparkInfo } from "../types";
import { SparkMark } from "./SparkMark";

const UNIX_CMD =
  "curl -fsSL https://raw.githubusercontent.com/KekkoTech-Software/SPARK/main/install.sh | sh";
const WIN_CMD =
  'powershell -c "curl.exe -fsSL https://raw.githubusercontent.com/KekkoTech-Software/SPARK/main/install.ps1 | Out-String | iex"';

interface MissingCliViewProps {
  info: SparkInfo;
  locale: Locale;
  checking: boolean;
  onRecheck: () => void;
}

export function MissingCliView({
  info,
  locale,
  checking,
  onRecheck,
}: MissingCliViewProps) {
  const [copied, setCopied] = useState(false);
  const isWin = info.os === "windows";
  const command = isWin ? WIN_CMD : UNIX_CMD;
  const t = (key: Parameters<typeof formatMessage>[1]) => formatMessage(locale, key);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  return (
    <div className="missing-screen">
      <div className="missing-card">
        <div style={{ display: "flex", justifyContent: "center" }}>
          <SparkMark size={64} />
        </div>
        <h1>{t("missingTitle")}</h1>
        <p>{t("missingBody")}</p>

        <div className="cmd-box">
          <div className="cmd-hint">
            {isWin ? t("installHintWin") : t("installHintUnix")}
          </div>
          <div className="cmd-code">{command}</div>
        </div>

        <div className="missing-actions">
          <button type="button" className="btn" onClick={() => void handleCopy()}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? t("copied") : t("copyCommand")}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onRecheck}
            disabled={checking}
          >
            <RefreshCw size={14} className={checking ? "spin" : ""} />
            <span>{t("checkAgain")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
