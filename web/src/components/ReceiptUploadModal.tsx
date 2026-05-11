import { X } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { type CompanyRow, uploadReceiptsByAccountant } from "../api";

interface ReceiptUploadModalProps {
  open: boolean;
  companies: CompanyRow[];
  selectedCompanyId: string | null;
  onClose: () => void;
  onUploaded: (companyId: string, count: number) => void;
}

export function ReceiptUploadModal({
  open,
  companies,
  selectedCompanyId,
  onClose,
  onUploaded
}: ReceiptUploadModalProps) {
  const [companyId, setCompanyId] = useState<string>(selectedCompanyId ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => Boolean(companyId) && files.length > 0 && !saving, [companyId, files, saving]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      const result = await uploadReceiptsByAccountant(companyId, files);
      onUploaded(companyId, result.uploaded_count);
      setFiles([]);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Fisler yuklenemedi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="receipt-upload-title">
        <div className="modal-header">
          <h2 id="receipt-upload-title">Yeni Fis Yukle</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Kapat">
            <X size={18} />
          </button>
        </div>
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Sirket sec
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              required
            >
              <option value="">Sirket seciniz</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.company_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Fis gorselleri
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
              required
            />
          </label>
          {files.length > 0 ? (
            <div className="settings-note">{files.length} dosya secildi.</div>
          ) : null}
          {error ? <div className="error-message">{error}</div> : null}
          <button className="primary-button" type="submit" disabled={!canSubmit}>
            {saving ? "Yukleniyor..." : "Yuklemeyi Baslat"}
          </button>
        </form>
      </div>
    </div>
  );
}

