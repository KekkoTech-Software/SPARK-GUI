import { useState } from "react";
import { Check, CheckCircle2, Copy, RefreshCw, Trash2, XCircle } from "lucide-react";
import { formatMessage } from "../i18n";
import type { Locale, TaskRecord } from "../types";

interface ActivityViewProps {
  tasks: TaskRecord[];
  locale: Locale;
  onClear: () => void;
}

export function ActivityView({ tasks, locale, onClear }: ActivityViewProps) {
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const t = (key: Parameters<typeof formatMessage>[1]) => formatMessage(locale, key);

  const handleCopy = async (task: TaskRecord) => {
    const content = task.lines.map((l) => l.line).join("\n");
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(task.taskId);
      setTimeout(() => setCopiedId((prev) => (prev === task.taskId ? null : prev)), 1500);
    } catch {
      // Clipboard unavailable.
    }
  };

  const hasFinished = tasks.some((task) => task.state !== "running");

  return (
    <div>
      <header className="view-header">
        <div>
          <h1 className="view-title">{t("activityTitle")}</h1>
          <p className="view-subtitle">{t("activitySubtitle")}</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn"
            onClick={onClear}
            disabled={!hasFinished}
          >
            <Trash2 size={14} />
            <span>{t("activityClear")}</span>
          </button>
        </div>
      </header>

      {tasks.length === 0 ? (
        <div className="list-frame">
          <div className="empty-state">{t("activityEmpty")}</div>
        </div>
      ) : (
        <div className="activity-list">
          {tasks.map((task) => (
            <div className="activity-entry" key={task.taskId}>
              <div className="activity-head">
                <div className="activity-cmd">
                  {task.state === "running" && (
                    <RefreshCw size={14} className="spin" style={{ color: "var(--accent)" }} />
                  )}
                  {task.state === "success" && (
                    <CheckCircle2 size={14} style={{ color: "var(--success)" }} />
                  )}
                  {task.state === "error" && (
                    <XCircle size={14} style={{ color: "var(--danger)" }} />
                  )}
                  <code>{task.label}</code>
                </div>
                <div className="activity-meta">
                  <span className="mono">{task.startedAt}</span>
                  <span
                    className={`status-pill ${
                      task.state === "success"
                        ? "status-up_to_date"
                        : task.state === "error"
                          ? "status-error"
                          : "status-update_available"
                    }`}
                  >
                    {task.state === "running"
                      ? t("activityRunning")
                      : task.state === "success"
                        ? t("activitySuccess")
                        : t("activityError")}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-icon"
                    title={t("activityCopy")}
                    onClick={() => void handleCopy(task)}
                  >
                    {copiedId === task.taskId ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                </div>
              </div>
              <div className="activity-output">
                {task.lines.length === 0 && task.state === "running" ? (
                  <span className="line-stdout">...</span>
                ) : (
                  task.lines.map((entry, idx) => (
                    <div
                      key={idx}
                      className={entry.stream === "stderr" ? "line-stderr" : "line-stdout"}
                    >
                      {entry.line || " "}
                    </div>
                  ))
                )}
                {task.error && task.lines.length === 0 && (
                  <div className="line-stderr">{task.error}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
