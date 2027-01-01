import { X } from "lucide-react";
import { formatMessage } from "../i18n";
import type { Locale } from "../types";

interface ConfirmModalProps {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  locale: Locale;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  title,
  body,
  confirmLabel,
  danger = false,
  locale,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const t = (key: Parameters<typeof formatMessage>[1]) => formatMessage(locale, key);

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onCancel}
            aria-label={t("close")}
          >
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">{body}</div>
        <div className="modal-footer">
          <button type="button" className="btn" onClick={onCancel}>
            {t("cancel")}
          </button>
          <button
            type="button"
            className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
