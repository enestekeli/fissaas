import type { QuotaSummary } from "../api";
import { Skeleton } from "./Spinner";

interface QuotaProgressProps {
  summary: QuotaSummary | null;
  loading?: boolean;
}

export function QuotaProgress({ summary, loading }: QuotaProgressProps) {
  if (loading) {
    return (
      <section className="quota-panel" aria-label="Genel kota durumu">
        <div>
          <p className="eyebrow">Genel Kota</p>
          <h1>Sirketlerim</h1>
        </div>
        <div className="quota-metrics">
          <span><Skeleton height={16} width={80} /></span>
          <span><Skeleton height={16} width={80} /></span>
          <span><Skeleton height={16} width={80} /></span>
        </div>
        <div className="progress-track" aria-label="Kota yukleniyor">
          <Skeleton height={12} width="100%" />
        </div>
      </section>
    );
  }

  const total = summary?.total_monthly_quota ?? 0;
  const used = summary?.used_quota ?? 0;
  const remaining = summary?.remaining_quota ?? 0;
  const percent = total > 0 ? Math.min(Math.round((used / total) * 100), 100) : 0;

  return (
    <section className="quota-panel" aria-label="Genel kota durumu">
      <div>
        <p className="eyebrow">Genel Kota</p>
        <h1>Sirketlerim</h1>
      </div>
      <div className="quota-metrics">
        <span>{used} kullanilan</span>
        <span>{remaining} kalan</span>
        <span>{total} toplam</span>
      </div>
      <div className="progress-track" aria-label={`Kota kullanimi yuzde ${percent}`}>
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </section>
  );
}
