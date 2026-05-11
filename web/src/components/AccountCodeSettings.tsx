import { FormEvent, useEffect, useState } from "react";
import {
  fetchAccountCodes,
  type AccountCodeRow,
  type CompanyRow,
  upsertAccountCode
} from "../api";
import { useToast } from "./Toast";

interface AccountCodeSettingsProps {
  company: CompanyRow;
  onChanged: () => void;
}

export function AccountCodeSettings({ company, onChanged }: AccountCodeSettingsProps) {
  const [codes, setCodes] = useState<AccountCodeRow[]>([]);
  const [unmatched, setUnmatched] = useState<string[]>([]);
  const [categoryName, setCategoryName] = useState("");
  const [accountCode, setAccountCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  async function loadCodes() {
    const result = await fetchAccountCodes(company.id);
    setCodes(result.account_codes);
    setUnmatched(result.unmatched_categories);
  }

  useEffect(() => {
    loadCodes().catch((caught) =>
      setError(caught instanceof Error ? caught.message : "Hesap kodlari yuklenemedi.")
    );
  }, [company.id]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    try {
      await upsertAccountCode(company.id, categoryName, accountCode);
      setCategoryName("");
      setAccountCode("");
      await loadCodes();
      toast(`"${categoryName}" → ${accountCode} kaydedildi.`);
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Hesap kodu kaydedilemedi.");
    }
  }

  return (
    <section className="settings-panel">
      <div>
        <h3>Hesap Kodu Ayarlari</h3>
        {unmatched.length > 0 ? (
          <p className="settings-note">Eslesmemis kategori: {unmatched.join(", ")}</p>
        ) : codes.length > 0 ? (
          <p className="settings-note">Tum kategoriler eslesmis gorunuyor.</p>
        ) : (
          <p className="settings-note">Henuz hesap kodu tanimlamasi yok.</p>
        )}
      </div>

      {codes.length > 0 ? (
        <div className="code-list">
          {codes.map((code) => (
            <span className="code-token" key={code.id}>
              {code.category_name}: {code.account_code}
            </span>
          ))}
        </div>
      ) : (
        <div className="empty-state" style={{ marginBottom: 0 }}>
          Asagidan yeni bir kategori ve hesap kodu eslemesi ekleyin.
        </div>
      )}

      <form className="inline-form" onSubmit={submit}>
        <input
          placeholder="Kategori"
          value={categoryName}
          onChange={(event) => setCategoryName(event.target.value)}
          required
        />
        <input
          placeholder="Hesap kodu"
          value={accountCode}
          onChange={(event) => setAccountCode(event.target.value)}
          required
        />
        <button className="primary-button" type="submit">
          Kaydet
        </button>
      </form>
      {error ? (
        <div className="error-message">
          {error}
          <button className="secondary-link" type="button" onClick={loadCodes} style={{ marginLeft: 12 }}>
            Tekrar Dene
          </button>
        </div>
      ) : null}
    </section>
  );
}
