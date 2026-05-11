import { FileText, PieChart } from "lucide-react";

export type CompanyTab = "kdv" | "receipts";

interface TabBarProps {
  activeTab: CompanyTab;
  onTabChange: (tab: CompanyTab) => void;
}

export function TabBar({ activeTab, onTabChange }: TabBarProps) {
  const tabs: { key: CompanyTab; label: string; icon: React.ReactNode }[] = [
    { key: "kdv", label: "KDV Ozeti", icon: <PieChart size={16} /> },
    { key: "receipts", label: "Faturalar", icon: <FileText size={16} /> }
  ];

  return (
    <div className="tabbar">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          className={`tabbar-item${activeTab === tab.key ? " active" : ""}`}
          type="button"
          onClick={() => onTabChange(tab.key)}
        >
          {tab.icon}
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
