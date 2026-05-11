import type { CompanyRow } from "../api";

interface CompaniesTableProps {
  companies: CompanyRow[];
  selectedCompanyId?: string;
  onSelectCompany?: (company: CompanyRow) => void;
}

function formatLastUpload(value: string | null) {
  if (!value) {
    return "Yukleme yok";
  }

  return new Date(value).toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function CompaniesTable({ companies, selectedCompanyId, onSelectCompany }: CompaniesTableProps) {
  if (companies.length === 0) {
    return <div className="empty-state">Henüz kayıtlı şirket yok.</div>;
  }

  return (
    <div className="company-stack">
      {companies.map((company) => (
        <button
          className={`company-card ${selectedCompanyId === company.id ? "selected" : ""}`}
          key={company.id}
          type="button"
          onClick={() => onSelectCompany?.(company)}
        >
          <div>
            <strong>{company.company_name}</strong>
            <span>{company.vkn}</span>
          </div>
          <div className="company-card-meta">
            <span>{company.used_quota}/{company.allocated_quota} kota</span>
            <span>{company.pending_receipt_count} bekleyen</span>
            <span>{formatLastUpload(company.last_uploaded_at)}</span>
          </div>
        </button>
      ))}
    </div>
  );
}
