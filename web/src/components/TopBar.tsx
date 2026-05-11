import { Bell, CalendarDays, CircleHelp, Download, Search, User } from "lucide-react";
import type { CompanyRow } from "../api";

interface TopBarProps {
  company: CompanyRow | null;
  month: string;
  onMonthChange: (month: string) => void;
  onExport: (kind: "excel" | "luca") => void;
  userName?: string;
  showCompanyInfo?: boolean;
  showExportActions?: boolean;
}

export function TopBar({
  company,
  month,
  onMonthChange,
  onExport,
  userName,
  showCompanyInfo = true,
  showExportActions = true
}: TopBarProps) {
  return (
    <header className="topbar glass-panel">
      <div className="topbar-main-row">
        <div className="topbar-left">
        {company && showCompanyInfo ? (
          <>
            <h1 className="topbar-title">{company.company_name}</h1>
            <span className="topbar-subtitle">VKN: {company.vkn}</span>
          </>
        ) : (
          <h1 className="topbar-title">Ana Sayfa</h1>
        )}
        </div>

        <div className="topbar-tools">
          <div className="topbar-search">
            <Search size={16} />
            <input type="text" placeholder="Search..." />
          </div>
          <button className="icon-button topbar-round-btn" type="button" aria-label="Bildirimler">
            <Bell size={16} />
          </button>
          <button className="icon-button topbar-round-btn" type="button" aria-label="Yardim">
            <CircleHelp size={16} />
          </button>
          <div className="topbar-avatar" aria-hidden>
            <User size={16} />
          </div>
        </div>
      </div>

      <div className="topbar-actions">
        <input
          className="topbar-month topbar-glass-input"
          type="month"
          value={month}
          onChange={(e) => onMonthChange(e.target.value)}
          aria-label="Ay secimi"
        />
        <CalendarDays size={16} className="topbar-month-icon" />
        {company && showExportActions ? (
          <>
            <button
              className="topbar-btn glass-btn"
              type="button"
              onClick={() => onExport("excel")}
              title="Excel export"
            >
              <Download size={16} />
              <span className="topbar-btn-label">Excel</span>
            </button>
            <button
              className="topbar-btn glass-btn"
              type="button"
              onClick={() => onExport("luca")}
              title="Luca export"
            >
              <Download size={16} />
              <span className="topbar-btn-label">Luca</span>
            </button>
          </>
        ) : null}
        {userName ? (
          <div className="topbar-user">
            <User size={16} />
            <span>{userName}</span>
          </div>
        ) : null}
      </div>
    </header>
  );
}
