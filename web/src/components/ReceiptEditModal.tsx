import { ImageOff, X, ZoomIn, ZoomOut } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import type { ReceiptRow } from "../api";

interface ReceiptEditModalProps {
  receipt: ReceiptRow | null;
  onClose: () => void;
  onSave: (receipt: ReceiptRow) => Promise<void>;
}

export function ReceiptEditModal({
  receipt,
  onClose,
  onSave
}: ReceiptEditModalProps) {
  const [draft, setDraft] = useState<ReceiptRow | null>(receipt);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [persistAccountCode, setPersistAccountCode] = useState(false);
  const [imageZoomed, setImageZoomed] = useState(false);
  const firstInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(receipt);
    setError(null);
    setPersistAccountCode(false);
    setImageZoomed(false);
    firstInput.current?.focus();
  }, [receipt]);

  useEffect(() => {
    if (!receipt) return;

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key === "Tab") {
        const modal = document.querySelector('[role="dialog"]');
        if (!modal) return;

        const focusable = modal.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === first) {
            event.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [receipt, onClose]);

  if (!receipt || !draft) {
    return null;
  }

  function update(fields: Partial<ReceiptRow>) {
    setDraft((prev) => (prev ? { ...prev, ...fields } : prev));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({ ...draft, persist_account_code: persistAccountCode } as ReceiptRow);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Fis kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  const statusLabel =
    draft.status === "approved"
      ? "Onaylandi"
      : draft.status === "rejected"
        ? "Reddedildi"
        : "Bekliyor";

  const statusClass =
    draft.status === "approved"
      ? "status active"
      : draft.status === "rejected"
        ? "status inactive"
        : "";

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="wide-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-edit-title"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">
              Fis Satiri Duzenle
              {draft.status !== "pending" ? (
                <span className={statusClass} style={{ marginLeft: 10 }}>
                  {statusLabel}
                </span>
              ) : null}
            </p>
            <h2 id="receipt-edit-title">
              {draft.receipt_no} — {draft.vendor_vkn}
            </h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Kapat">
            <X size={18} />
          </button>
        </div>

        <div className="receipt-edit-grid">
          <div className="receipt-image-pane">
            {draft.image_url ? (
              <>
                <div className="image-toolbar">
                  <button
                    className="icon-button"
                    type="button"
                    onClick={() => setImageZoomed((v) => !v)}
                    aria-label={imageZoomed ? "Kucult" : "Buyut"}
                  >
                    {imageZoomed ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
                  </button>
                </div>
                <img
                  src={draft.image_url}
                  alt={`Fis ${draft.receipt_no}`}
                  style={{
                    transform: imageZoomed ? "scale(1.5)" : "scale(1)",
                    cursor: imageZoomed ? "zoom-out" : "zoom-in"
                  }}
                  onClick={() => setImageZoomed((v) => !v)}
                />
              </>
            ) : (
              <div className="no-image">
                <ImageOff size={40} />
                <span>Gorsel mevcut degil</span>
              </div>
            )}
          </div>

          <form className="receipt-edit-form" onSubmit={submit}>
            <div className="edit-row">
              <label>
                Tarih
                <input
                  ref={firstInput}
                  type="date"
                  value={draft.receipt_date}
                  onChange={(e) => update({ receipt_date: e.target.value })}
                  required
                />
              </label>
              <label>
                Fis No
                <input
                  value={draft.receipt_no}
                  onChange={(e) => update({ receipt_no: e.target.value })}
                  required
                />
              </label>
            </div>
            <label>
              VKN
              <input
                value={draft.vendor_vkn}
                onChange={(e) => update({ vendor_vkn: e.target.value })}
                required
                pattern="[0-9]{10,11}"
              />
            </label>
            <div className="edit-row">
              <label>
                Tutar
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={draft.total_amount}
                  onChange={(e) => update({ total_amount: Number(e.target.value) })}
                  required
                />
              </label>
              <label>
                KDV Orani (%)
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={draft.tax_rate}
                  onChange={(e) => update({ tax_rate: Number(e.target.value) })}
                  required
                />
              </label>
            </div>
            <label>
              KDV Tutari
              <input
                type="number"
                min={0}
                step="0.01"
                value={draft.tax_amount}
                onChange={(e) => update({ tax_amount: Number(e.target.value) })}
                required
              />
            </label>
            <div className="edit-row">
              <label>
                Kategori
                <input
                  value={draft.category}
                  onChange={(e) => update({ category: e.target.value })}
                  required
                />
              </label>
              <label>
                Hesap Kodu
                <input
                  value={draft.account_code ?? ""}
                  onChange={(e) => update({ account_code: e.target.value || null })}
                />
              </label>
            </div>
            <label className="checkbox-row">
              <input
                checked={persistAccountCode}
                type="checkbox"
                onChange={(e) => setPersistAccountCode(e.target.checked)}
              />
              Bu hesap kodunu kategori icin kalici kaydet
            </label>

            {error ? <div className="error-message">{error}</div> : null}

            {draft.confidence_score != null ? (
              <p className="settings-note" style={{ margin: 0 }}>
                OCR guven skoru: %{draft.confidence_score}
              </p>
            ) : null}

            <div className="edit-actions">
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? "Guncelleniyor" : "Bilgileri Guncelle"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
