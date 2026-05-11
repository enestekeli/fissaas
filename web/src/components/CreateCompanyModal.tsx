import { X } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import type { CreateCompanyInput, CreateCompanyResponse } from "../api";
import { createCompany } from "../api";

interface CreateCompanyModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (response: CreateCompanyResponse) => void;
}

const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const USERNAME_SUFFIX_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomToken(length: number, alphabet: string) {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function normalizeCompanyName(value: string) {
  return value
    .toUpperCase()
    .replace(/Ç/g, "C")
    .replace(/Ğ/g, "G")
    .replace(/İ/g, "I")
    .replace(/Ö/g, "O")
    .replace(/Ş/g, "S")
    .replace(/Ü/g, "U")
    .replace(/[^A-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function generateMobileUsername(companyName: string) {
  const normalized = normalizeCompanyName(companyName);
  const chunks = normalized.split(" ").filter(Boolean);
  const base = chunks.length > 0 ? chunks.map((chunk) => chunk.slice(0, 3)).join("") : "FIRMA";
  const suffix = randomToken(4, USERNAME_SUFFIX_ALPHABET);
  return `${base}${suffix}`.slice(0, 20);
}

function generateMobilePassword() {
  return randomToken(10, PASSWORD_ALPHABET);
}

function initialForm(): CreateCompanyInput {
  return {
    company_name: "",
    vkn: "",
    allocated_quota: 50,
    mobile_username: generateMobileUsername(""),
    mobile_password: generateMobilePassword()
  };
}

export function CreateCompanyModal({ open, onClose, onCreated }: CreateCompanyModalProps) {
  const [form, setForm] = useState<CreateCompanyInput>(() => initialForm());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload: CreateCompanyInput = {
        company_name: form.company_name,
        vkn: form.vkn,
        allocated_quota: form.allocated_quota,
        mobile_username: form.mobile_username.trim().toUpperCase(),
        mobile_password: form.mobile_password
      };
      const response = await createCompany(payload);
      setForm(initialForm());
      onCreated(response);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sirket eklenemedi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="new-company-title">
        <div className="modal-header">
          <h2 id="new-company-title">Yeni Sirket Ekle</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Kapat">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="form">
          <label>
            Sirket adi
            <input
              value={form.company_name}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  company_name: event.target.value
                }))
              }
              required
              minLength={2}
            />
          </label>
          <label>
            VKN
            <input
              value={form.vkn}
              onChange={(event) => setForm({ ...form, vkn: event.target.value })}
              required
              inputMode="numeric"
              pattern="[0-9]{10,11}"
            />
          </label>
          <label>
            Aylik kota
            <input
              value={form.allocated_quota}
              onChange={(event) =>
                setForm({ ...form, allocated_quota: Number(event.target.value) })
              }
              required
              type="number"
              min={1}
            />
          </label>
          <label>
            Kullanici adi belirle
            <div className="input-with-action">
              <input
                value={form.mobile_username}
                onChange={(event) =>
                  setForm({ ...form, mobile_username: event.target.value.toUpperCase() })
                }
                required
                minLength={4}
                maxLength={20}
                pattern="[A-Za-z0-9_-]{4,20}"
              />
              <button
                className="secondary-link"
                type="button"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    mobile_username: generateMobileUsername(current.company_name)
                  }))
                }
              >
                Uret
              </button>
            </div>
          </label>
          <label>
            Sifre belirle
            <div className="input-with-action">
              <input
                value={form.mobile_password}
                onChange={(event) => setForm({ ...form, mobile_password: event.target.value })}
                required
                minLength={8}
                maxLength={64}
              />
              <button
                className="secondary-link"
                type="button"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    mobile_password: generateMobilePassword()
                  }))
                }
              >
                Uret
              </button>
            </div>
          </label>
          {error ? <div className="error-message">{error}</div> : null}
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? "Kaydediliyor" : "Sirketi Ekle"}
          </button>
        </form>
      </div>
    </div>
  );
}

