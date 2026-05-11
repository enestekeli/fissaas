import { Building2, Home, LogOut, Settings, UserRound } from "lucide-react";

export type AppSection = "home" | "operation" | "account" | "settings";

interface AppHeaderProps {
  activeSection: AppSection;
  onLogout: () => void;
  onSelect: (section: AppSection) => void;
}

export function AppHeader({ activeSection, onLogout, onSelect }: AppHeaderProps) {
  return (
    <header className="app-header">
      <div>
        <strong>Fis SaaS</strong>
        <span>Musavir Operasyon Paneli</span>
      </div>
      <nav className="app-nav" aria-label="Ana navigasyon">
        <button
          className={activeSection === "home" ? "nav-button active" : "nav-button"}
          type="button"
          onClick={() => onSelect("home")}
        >
          <Home size={17} />
          Ana Sayfa
        </button>
        <button
          className={activeSection === "operation" ? "nav-button active" : "nav-button"}
          type="button"
          onClick={() => onSelect("operation")}
        >
          <Building2 size={17} />
          Fisler
        </button>
        <button
          className={activeSection === "account" ? "nav-button active" : "nav-button"}
          type="button"
          onClick={() => onSelect("account")}
        >
          <UserRound size={17} />
          Hesabim
        </button>
        <button
          className={activeSection === "settings" ? "nav-button active" : "nav-button"}
          type="button"
          onClick={() => onSelect("settings")}
        >
          <Settings size={17} />
          Ayarlar
        </button>
        <button className="nav-button" type="button" onClick={onLogout}>
          <LogOut size={17} />
          Cikis
        </button>
      </nav>
    </header>
  );
}
