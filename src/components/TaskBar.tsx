import { RefreshCw } from "lucide-react";
import { formatMessage } from "../i18n";
import type { Locale, TaskRecord } from "../types";

interface TaskBarProps {
  task: TaskRecord;
  locale: Locale;
  onOpenActivity: () => void;
}

export function TaskBar({ task, locale, onOpenActivity }: TaskBarProps) {
  const lastLine = task.lines.length > 0 ? task.lines[task.lines.length - 1].line : "...";
  const t = (key: Parameters<typeof formatMessage>[1]) => formatMessage(locale, key);

  return (
    <div className="task-bar">
      <div className="task-bar-left">
        <RefreshCw size={14} className="spin" style={{ color: "var(--accent)", flexShrink: 0 }} />
        <span className="task-bar-label">{task.label}</span>
        <span className="task-bar-line">{lastLine}</span>
      </div>
      <button type="button" className="btn btn-sm" onClick={onOpenActivity}>
        {t("activityView")}
      </button>
    </div>
  );
}
