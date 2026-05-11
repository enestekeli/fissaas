import { useEffect, useState } from "react";
import { Camera, ChevronRight, FileSpreadsheet, FileText, ReceiptText, Store } from "lucide-react";
import {
  fetchAccountantOverview,
  fetchKdvSummary,
  type AccountantOverviewResponse,
  type KdvSummaryResponse,
  type CompanyRow
} from "../api";
import { Skeleton } from "./Spinner";

interface AccountantOverviewProps {
  company: CompanyRow;
  month: string;
  onOpenUploadModal: () => void;
}

function monthLabel(value: string) {
  const [year, month] = value.split("-").map(Number);
  if (!year || !month) return value;
  const date = new Date(Date.UTC(year, month - 1, 1));
  return date.toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function AccountantOverview({ company, month, onOpenUploadModal }: AccountantOverviewProps) {
  const [data, setData] = useState<AccountantOverviewResponse | null>(null);
  const [kdvData, setKdvData] = useState<KdvSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      fetchAccountantOverview(company.id, month),
      fetchKdvSummary(company.id, month)
    ])
      .then(([overview, kdv]) => {
        if (!cancelled) setData(overview);
        if (!cancelled) setKdvData(kdv);
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Ozet verisi yuklenemedi.");
        }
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
      <section className="overview-panel">
        <div className="overview-headline">
          <Skeleton height={14} width={180} />
          <Skeleton height={12} width={240} />
        </div>
        <div className="kdv-metrics">
          {Array.from({ length: 6 }).map((_, i) => (
            <div className="kdv-metric-card" key={i}>
              <Skeleton height={14} width={130} />
              <Skeleton height={28} width={90} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="overview-panel">
        <div className="error-message">{error}</div>
      </section>
    );
  }

  if (!data) return null;

  const monthText = monthLabel(data.month.value);
  const companyMonthly = data.month.selected_company_receipt_count;
  const companyToday = data.today.selected_company_receipt_count;
  const totalKdv = kdvData?.grand_total.tax_amount ?? 0;
  const totalExpense = kdvData?.grand_total.total_amount ?? 0;
  const companyQuotaRatio = Math.min(100, (companyMonthly / Math.max(company.allocated_quota, 1)) * 100);

  function trMoney(value: number) {
    return value.toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  return (
    <section className="overview-panel">
      <div className="overview-headline">
        <h2>Gunluk / Aylik Ozet</h2>
        <p>Muhasebeci genelindeki fis aktivitesi ve secili sirket takibi</p>
      </div>

      <div className="dashboard-metrics-grid dashboard-metrics-grid-home">
        <div className="dash-card glass-panel">
          <span className="dash-card-icon"><Store size={16} /></span>
          <span className="kdv-metric-label">Bugun fis yukleyen sirket</span>
          <strong>{data.today.active_company_count}</strong>
        </div>
        <div className="dash-card glass-panel">
          <span className="dash-card-icon dash-card-icon-green"><ReceiptText size={16} /></span>
          <span className="kdv-metric-label">Bugun cekilen toplam fis</span>
          <strong>{data.today.receipt_count}</strong>
        </div>
        <div className="dash-card glass-panel">
          <span className="dash-card-icon dash-card-icon-orange"><Store size={16} /></span>
          <span className="kdv-metric-label">{monthText} fis yukleyen sirket</span>
          <strong>{data.month.active_company_count}</strong>
        </div>
        <div className="dash-card glass-panel">
          <span className="dash-card-icon"><FileSpreadsheet size={16} /></span>
          <span className="kdv-metric-label">{monthText} toplam fis</span>
          <strong>{data.month.receipt_count}</strong>
        </div>
      </div>

      <div className="dashboard-bottom-grid">
        <div className="glass-panel dashboard-company-card">
          <div className="dashboard-company-head">
            <h4>{company.company_name} Detay</h4>
            <button type="button" className="dashboard-link-btn">
              Tumunu Gor
            </button>
          </div>
          <div className="dashboard-mini-grid">
            <div className="dashboard-mini-card">
              <p>Bu ay yuklenen fis</p>
              <strong>
                {companyMonthly} <span>/ {company.allocated_quota}</span>
              </strong>
              <div className="dashboard-progress">
                <div className="dashboard-progress-fill" style={{ width: `${companyQuotaRatio}%` }} />
              </div>
            </div>
            <div className="dashboard-mini-card">
              <p>Toplam KDV</p>
              <strong className="dashboard-money-kdv">₺{trMoney(totalKdv)}</strong>
            </div>
            <div className="dashboard-mini-card">
              <p>Toplam Gider</p>
              <strong className="dashboard-money-expense">₺{trMoney(totalExpense)}</strong>
            </div>
          </div>
          <div className="dashboard-company-stats">
            <div>
              <span>Bugun</span>
              <strong>{companyToday}</strong>
            </div>
            <div>
              <span>Aylik Toplam</span>
              <strong>{companyMonthly}</strong>
            </div>
          </div>
        </div>

        <div className="glass-panel dashboard-actions-card">
          <h4>Hizli Islemler</h4>
          <button className="dashboard-action-btn" type="button" onClick={onOpenUploadModal}>
            <span className="dashboard-action-icon">
              <Camera size={18} />
            </span>
            <span>Yeni Fis Yukle</span>
            <ChevronRight size={16} />
          </button>
          <button className="dashboard-action-btn" type="button">
            <span className="dashboard-action-icon dash-action-doc">
              <FileText size={18} />
            </span>
            <span>Rapor Olustur</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
