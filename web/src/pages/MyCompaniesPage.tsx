import { useCallback, useEffect, useState } from "react";
import {
  type CompanyRow,
  type CreateCompanyResponse,
  type QuotaSummary,
  fetchCompanies,
  fetchQuotaSummary
} from "../api";
import { AccountantOverview } from "../components/AccountantOverview";
import { AccountPage } from "../components/AccountPage";
import { AccountantLoginPanel } from "../components/AccountantLoginPanel";
import type { AppSection } from "../components/AppHeader";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { CreateCompanyModal } from "../components/CreateCompanyModal";
import { ReceiptApprovalPanel } from "../components/ReceiptApprovalPanel";
import { ReceiptUploadModal } from "../components/ReceiptUploadModal";
import { SettingsPage } from "../components/SettingsPage";
import { Sidebar } from "../components/Sidebar";
import { SkeletonCard } from "../components/Spinner";
import { ToastProvider, useToast } from "../components/Toast";
import { TopBar } from "../components/TopBar";
import { downloadExport } from "../api";

const currentMonth = new Date().toISOString().slice(0, 7);

function Dashboard() {
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [summary, setSummary] = useState<QuotaSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [success, setSuccess] = useState<CreateCompanyResponse | null>(null);
  const [selectedCompany, setSelectedCompany] = useState<CompanyRow | null>(null);
  const [hasToken, setHasToken] = useState(() => Boolean(localStorage.getItem("accountant_token")));
  const [activeSection, setActiveSection] = useState<AppSection>("home");
  const [month, setMonth] = useState(currentMonth);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const { toast } = useToast();

  const loadDashboard = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const [companyResult, quotaResult] = await Promise.all([
        fetchCompanies(),
        fetchQuotaSummary()
      ]);
      setCompanies(companyResult.companies);
      setSummary(quotaResult);
      setSelectedCompany((current) => {
        if (current && companyResult.companies.find((c) => c.id === current.id)) return current;
        return companyResult.companies[0] ?? null;
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Veriler yuklenemedi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hasToken) {
      void loadDashboard();
    } else {
      setLoading(false);
    }
  }, [hasToken, loadDashboard]);

  function handleCreated(response: CreateCompanyResponse) {
    setCompanies((current) =>
      [...current, response.company].sort((a, b) =>
        a.company_name.localeCompare(b.company_name, "tr")
      )
    );
    setSelectedCompany(response.company);
    setSuccess(response);
    toast("Sirket eklendi.");
    void fetchQuotaSummary().then(setSummary);
  }

  function handleReceiptChanged() {
    void loadDashboard();
  }

  async function handleExport(kind: "excel" | "luca") {
    if (!selectedCompany) return;
    try {
      await downloadExport(kind, selectedCompany.id, month);
      toast("Dosya indirildi.");
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : "Export alinamadi.", "error");
    }
  }

  function logout() {
    localStorage.removeItem("accountant_token");
    setHasToken(false);
    setCompanies([]);
    setSummary(null);
    setSelectedCompany(null);
    setActiveSection("home");
    setLogoutOpen(false);
  }

  if (!hasToken) {
    return (
      <main className="login-shell">
        <AccountantLoginPanel onLogin={() => setHasToken(true)} />
      </main>
    );
  }

  function renderMainContent() {
    if (activeSection === "home") {
      return (
        <>
          <TopBar
            company={selectedCompany}
            month={month}
            onMonthChange={setMonth}
            onExport={handleExport}
            showCompanyInfo={false}
            showExportActions={true}
          />

          {selectedCompany ? (
            <div className="content-area">
              {success ? (
                <div className="success-message" style={{ marginBottom: 16 }}>
                  Sirket eklendi. Mobil giris bilgileri kaydedildi.
                </div>
              ) : null}
              <AccountantOverview
                company={selectedCompany}
                month={month}
                onOpenUploadModal={() => setUploadOpen(true)}
              />
            </div>
          ) : (
            <div className="content-area">
              {error ? (
                <div className="error-message">
                  {error}
                  <button
                    className="secondary-link"
                    type="button"
                    onClick={loadDashboard}
                    style={{ marginLeft: 12 }}
                  >
                    Tekrar Dene
                  </button>
                </div>
              ) : loading ? (
                <div style={{ display: "grid", gap: 12, padding: 24 }}>
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              ) : (
                <div className="empty-state">Ozet icin soldan bir sirket secin.</div>
              )}
            </div>
          )}
        </>
      );
    }

    if (activeSection === "account") {
      return <AccountPage quotaSummary={summary} />;
    }

    if (activeSection === "settings") {
      return <SettingsPage />;
    }

    return (
      <>
        <TopBar
          company={selectedCompany}
          month={month}
          onMonthChange={setMonth}
          onExport={handleExport}
        />

        {selectedCompany ? (
          <>
            {success ? (
              <div className="success-message" style={{ marginTop: 16 }}>
                Sirket eklendi. Mobil giris bilgileri kaydedildi.
              </div>
            ) : null}

            <div className="content-area">
              <ReceiptApprovalPanel
                company={selectedCompany}
                month={month}
                onReceiptChanged={handleReceiptChanged}
              />
            </div>
          </>
        ) : (
          <div className="content-area">
            {error ? (
              <div className="error-message">
                {error}
                <button
                  className="secondary-link"
                  type="button"
                  onClick={loadDashboard}
                  style={{ marginLeft: 12 }}
                >
                  Tekrar Dene
                </button>
              </div>
            ) : loading ? (
              <div style={{ display: "grid", gap: 12, padding: 24 }}>
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : (
              <div className="empty-state">
                Henuz kayitli sirket yok. Soldan bir sirket ekleyin.
              </div>
            )}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="app-layout">
      <Sidebar
        activeSection={activeSection}
        companies={companies}
        selectedCompanyId={selectedCompany?.id ?? null}
        onSelectSection={(section) => {
          setActiveSection(section);
        }}
        onSelectCompany={(company) => {
          setSelectedCompany(company);
          setActiveSection("operation");
          setSuccess(null);
        }}
        onAddCompany={() => setModalOpen(true)}
        onLogout={() => setLogoutOpen(true)}
        onScanReceipt={() => setUploadOpen(true)}
      />

      <main className="main-content">
        {renderMainContent()}
      </main>

      <CreateCompanyModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={handleCreated}
      />

      <ReceiptUploadModal
        open={uploadOpen}
        companies={companies}
        selectedCompanyId={selectedCompany?.id ?? null}
        onClose={() => setUploadOpen(false)}
        onUploaded={(companyId, count) => {
          const company = companies.find((item) => item.id === companyId);
          if (company) {
            setSelectedCompany(company);
          }
          toast(`${count} fis yuklendi.`);
          void loadDashboard();
        }}
      />

      <ConfirmDialog
        open={logoutOpen}
        title="Cikis Yap"
        message="Hesabinizdan cikis yapmak istediginize emin misiniz?"
        confirmLabel="Cikis Yap"
        cancelLabel="Vazgec"
        variant="danger"
        onConfirm={logout}
        onCancel={() => setLogoutOpen(false)}
      />
    </div>
  );
}

export function MyCompaniesPage() {
  return (
    <ToastProvider>
      <Dashboard />
    </ToastProvider>
  );
}
