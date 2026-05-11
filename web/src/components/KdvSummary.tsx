import { useEffect, useState } from "react";
import type { CompanyRow, KdvSummaryResponse } from "../api";
import { fetchKdvSummary } from "../api";
import { Skeleton, SkeletonTable } from "./Spinner";

interface KdvSummaryProps {
  company: CompanyRow;
  month: string;
}

function formatCurrency(value: number) {
  return value.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function KdvSummary({ company, month }: KdvSummaryProps) {
  const [data, setData] = useState<KdvSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchKdvSummary(company.id, month)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((caught) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "KDV ozeti yuklenemedi.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [company.id, month]);

  if (loading) {
    return (
      <div className="kdv-summary">
        <div className="kdv-metrics">
          <div className="kdv-metric-card">
            <Skeleton height={14} width={60} />
            <Skeleton height={28} width={100} />
          </div>
          <div className="kdv-metric-card">
            <Skeleton height={14} width={60} />
            <Skeleton height={28} width={100} />
          </div>
          <div className="kdv-metric-card">
            <Skeleton height={14} width={60} />
            <Skeleton height={28} width={100} />
          </div>
          <div className="kdv-metric-card">
            <Skeleton height={14} width={60} />
            <Skeleton height={28} width={100} />
          </div>
        </div>
        <SkeletonTable rows={3} cols={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="kdv-summary">
        <div className="error-message">
          {error}
          <button
            className="secondary-link"
            type="button"
            style={{ marginLeft: 12 }}
            onClick={() => {
              setLoading(true);
              setError(null);
              fetchKdvSummary(company.id, month)
                .then(setData)
                .catch((e) => setError(e instanceof Error ? e.message : "KDV ozeti yuklenemedi."))
                .finally(() => setLoading(false));
            }}
          >
            Tekrar Dene
          </button>
        </div>
      </div>
    );
  }

  if (!data || data.grand_total.receipt_count === 0) {
    return (
      <div className="kdv-summary">
        <div className="empty-state">Bu ay icin KDV verisi bulunamadi.</div>
      </div>
    );
  }

  const avgRate =
    data.grand_total.tax_amount > 0
      ? (data.grand_total.tax_amount / data.grand_total.matrah) * 100
      : 0;

  return (
    <div className="kdv-summary">
      <div className="kdv-metrics">
        <div className="kdv-metric-card kdv-metric-total">
          <span className="kdv-metric-label">Toplam KDV</span>
          <strong>{formatCurrency(data.grand_total.tax_amount)} ₺</strong>
        </div>
        <div className="kdv-metric-card">
          <span className="kdv-metric-label">Fis Sayisi</span>
          <strong>{data.grand_total.receipt_count}</strong>
        </div>
        <div className="kdv-metric-card">
          <span className="kdv-metric-label">Matrah</span>
          <strong>{formatCurrency(data.grand_total.matrah)} ₺</strong>
        </div>
        <div className="kdv-metric-card">
          <span className="kdv-metric-label">Ort. KDV Orani</span>
          <strong>%{avgRate.toFixed(1)}</strong>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>KDV Orani</th>
              <th>Fis Sayisi</th>
              <th>Matrah</th>
              <th>KDV Tutari</th>
              <th>Toplam</th>
              <th>Dagilim</th>
            </tr>
          </thead>
          <tbody>
            {data.groups.map((group) => {
              const pct =
                data.grand_total.total_amount > 0
                  ? (group.total_amount / data.grand_total.total_amount) * 100
                  : 0;
              return (
                <tr key={group.tax_rate}>
                  <td>
                    <span className="status active">%{group.tax_rate}</span>
                  </td>
                  <td>{group.receipt_count}</td>
                  <td>{formatCurrency(group.matrah)} ₺</td>
                  <td style={{ color: "#c0392b", fontWeight: 700 }}>
                    {formatCurrency(group.tax_amount)} ₺
                  </td>
                  <td>{formatCurrency(group.total_amount)} ₺</td>
                  <td>
                    <div className="kdv-distribution">
                      <div
                        className="kdv-distribution-fill"
                        style={{ width: `${Math.max(pct, 2)}%` }}
                      />
                      <span>%{pct.toFixed(1)}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td style={{ fontWeight: 800 }}>Genel Toplam</td>
              <td style={{ fontWeight: 800 }}>{data.grand_total.receipt_count}</td>
              <td style={{ fontWeight: 800 }}>{formatCurrency(data.grand_total.matrah)} ₺</td>
              <td style={{ color: "#c0392b", fontWeight: 800 }}>
                {formatCurrency(data.grand_total.tax_amount)} ₺
              </td>
              <td style={{ fontWeight: 800 }}>{formatCurrency(data.grand_total.total_amount)} ₺</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
