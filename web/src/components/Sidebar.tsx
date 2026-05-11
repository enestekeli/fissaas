import {
  Building2,
  Camera,
  Home,
  LogOut,
  Plus,
  ShieldUser,
  Settings,
  UserRound
} from "lucide-react";
import type { CompanyRow } from "../api";
import type { AppSection } from "./AppHeader";

interface SidebarProps {
  activeSection: AppSection;
  companies: CompanyRow[];
  selectedCompanyId: string | null;
  onSelectSection: (section: AppSection) => void;
  onSelectCompany: (company: CompanyRow) => void;
  onAddCompany: () => void;
  onLogout: () => void;
  onScanReceipt?: () => void;
  compact?: boolean;
}

export function Sidebar({
  activeSection,
  companies,
  selectedCompanyId,
  onSelectSection,
  onSelectCompany,
  onAddCompany,
  onLogout,
  onScanReceipt,
  compact
}: SidebarProps) {
  const navItems: { section: AppSection; label: string; icon: React.ReactNode }[] = [
    { section: "home", label: "Dashboard", icon: <Home size={18} /> },
    { section: "account", label: "Hesabim", icon: <UserRound size={18} /> },
    { section: "settings", label: "Settings", icon: <Settings size={18} /> },
    { section: "account", label: "Profile", icon: <ShieldUser size={18} /> }
  ];

  return (
    <aside className={`sidebar${compact ? " sidebar-compact" : ""}`}>
      <div className="sidebar-brand">
        <div className="sidebar-logo">FS</div>
        {!compact && (
          <div>
            <strong>Fis SaaS</strong>
            <span>FinScan AI</span>
          </div>
        )}
      </div>
      {!compact ? (
        <div className="sidebar-scan-wrap">
          <button className="sidebar-scan-btn" type="button" onClick={onScanReceipt}>
            <Camera size={16} />
            <span>Scan Receipt</span>
          </button>
        </div>
      ) : null}

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.section}
            className={`sidebar-nav-item${activeSection === item.section ? " active" : ""}`}
            type="button"
            onClick={() => onSelectSection(item.section)}
            title={compact ? item.label : undefined}
          >
            {item.icon}
            {!compact && <span>{item.label}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar-divider" />

      <div className="sidebar-companies">
        {!compact && (
          <div className="sidebar-section-header">
            <span>Firmalar</span>
            <button
              className="sidebar-add-btn"
              type="button"
              onClick={onAddCompany}
              title="Yeni Sirket Ekle"
            >
              <Plus size={16} />
            </button>
          </div>
        )}
        <div className="sidebar-company-list">
          {companies.map((c) => (
            <button
              key={c.id}
              className={`sidebar-company-item${c.id === selectedCompanyId ? " active" : ""}`}
              type="button"
              onClick={() => onSelectCompany(c)}
              title={compact ? c.company_name : undefined}
            >
              <span className="sidebar-company-dot" />
              {!compact && (
                <div className="sidebar-company-info">
                  <div className="sidebar-company-title-row">
                    <Building2 size={14} />
                    <strong>{c.company_name}</strong>
                  </div>
                  <span>
                    {c.used_quota}/{c.allocated_quota} kota
                  </span>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-footer">
        <button
          className="sidebar-nav-item sidebar-logout"
          type="button"
          onClick={onLogout}
          title={compact ? "Cikis" : undefined}
        >
          <LogOut size={18} />
          {!compact && <span>Cikis</span>}
        </button>
      </div>
    </aside>
  );
}

export type { AppSection };
