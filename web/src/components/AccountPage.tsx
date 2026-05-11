import { FormEvent, useEffect, useState } from "react";
import {
  fetchAccountantProfile,
  type AccountantProfile,
  type QuotaSummary,
  updateAccountantProfile
} from "../api";
import { Skeleton } from "./Spinner";
import { useToast } from "./Toast";

interface AccountPageProps {
  quotaSummary: QuotaSummary | null;
}

export function AccountPage({ quotaSummary }: AccountPageProps) {
  const [profile, setProfile] = useState<AccountantProfile | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchAccountantProfile()
      .then((result) => {
        setProfile(result.profile);
        setName(result.profile.name);
        setEmail(result.profile.email);
      })
      .catch((caught) =>
        setError(caught instanceof Error ? caught.message : "Profil yuklenemedi.")
      )
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const result = await updateAccountantProfile(name, email);
      setProfile(result.profile);
      toast("Hesap bilgileri guncellendi.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Profil kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="product-panel">
        <div>
          <p className="eyebrow">Hesabim</p>
          <h2>Musavir Bilgileri</h2>
        </div>
        <div className="summary-grid">
          <div className="metric-card">
            <Skeleton height={14} width={80} />
            <Skeleton height={30} width={60} />
          </div>
          <div className="metric-card">
            <Skeleton height={14} width={80} />
            <Skeleton height={30} width={60} />
          </div>
          <div className="metric-card">
            <Skeleton height={14} width={80} />
            <Skeleton height={30} width={60} />
          </div>
        </div>
        <div className="settings-form">
          <Skeleton height={42} />
          <Skeleton height={42} />
          <Skeleton height={42} width={160} />
        </div>
      </section>
    );
  }

  return (
    <section className="product-panel">
      <div>
        <p className="eyebrow">Hesabim</p>
        <h2>Musavir Bilgileri</h2>
      </div>
      <div className="summary-grid">
        <div className="metric-card">
          <span>Toplam Kota</span>
          <strong>{quotaSummary?.total_monthly_quota ?? profile?.total_monthly_quota ?? 0}</strong>
        </div>
        <div className="metric-card">
          <span>Kullanilan</span>
          <strong>{quotaSummary?.used_quota ?? profile?.used_quota ?? 0}</strong>
        </div>
        <div className="metric-card">
          <span>Kalan</span>
          <strong>{quotaSummary?.remaining_quota ?? 0}</strong>
        </div>
      </div>
      <form className="settings-form" onSubmit={submit}>
        <label>
          Ad Soyad / Unvan
          <input value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        {profile ? (
          <div className="settings-note">
            Hesap acilis tarihi: {new Date(profile.created_at).toLocaleDateString("tr-TR")}
          </div>
        ) : null}
        {error ? (
          <div className="error-message">
            {error}
            <button
              className="secondary-link"
              type="button"
              onClick={() => {
                setError(null);
                fetchAccountantProfile()
                  .then((r) => {
                    setProfile(r.profile);
                    setName(r.profile.name);
                    setEmail(r.profile.email);
                  })
                  .catch((e) => setError(e instanceof Error ? e.message : "Profil yuklenemedi."));
              }}
              style={{ marginLeft: 12 }}
            >
              Tekrar Dene
            </button>
          </div>
        ) : null}
        <button className="primary-button" type="submit" disabled={saving}>
          {saving ? "Kaydediliyor" : "Hesabi Kaydet"}
        </button>
      </form>
    </section>
  );
}
