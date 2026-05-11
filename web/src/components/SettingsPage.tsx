import { useEffect, useState } from "react";
import { useToast } from "./Toast";

type ExportFormat = "excel" | "luca";

export function SettingsPage() {
  const [defaultExport, setDefaultExport] = useState<ExportFormat>(() => {
    return (localStorage.getItem("default_export_format") as ExportFormat | null) ?? "luca";
  });
  const [showLowConfidence, setShowLowConfidence] = useState(() => {
    return localStorage.getItem("show_low_confidence_first") !== "false";
  });
  const { toast } = useToast();

  useEffect(() => {
    localStorage.setItem("default_export_format", defaultExport);
  }, [defaultExport]);

  useEffect(() => {
    localStorage.setItem("show_low_confidence_first", String(showLowConfidence));
  }, [showLowConfidence]);

  function handleExportChange(format: ExportFormat) {
    setDefaultExport(format);
    toast(format === "luca" ? "Varsayilan export: Luca CSV" : "Varsayilan export: Standart Excel CSV");
  }

  function handleLowConfChange(checked: boolean) {
    setShowLowConfidence(checked);
    toast(checked ? "Dusuk guvenli fisler oncelikli." : "Normal siralama aktif.");
  }

  return (
    <section className="product-panel">
      <div>
        <p className="eyebrow">Ayarlar</p>
        <h2>Calisma Tercihleri</h2>
      </div>
      <div className="settings-grid">
        <div className="settings-card">
          <h3>Export Tercihi</h3>
          <label>
            Varsayilan format
            <select
              value={defaultExport}
              onChange={(event) => handleExportChange(event.target.value as ExportFormat)}
            >
              <option value="luca">Luca CSV</option>
              <option value="excel">Standart Excel CSV</option>
            </select>
          </label>
          <p className="settings-note">
            Excel ve Luca butonlari her zaman gorunur, seciminiz varsayilan export formatini
            belirler.
          </p>
        </div>
        <div className="settings-card">
          <h3>Kontrol Akisi</h3>
          <label className="checkbox-row">
            <input
              checked={showLowConfidence}
              type="checkbox"
              onChange={(event) => handleLowConfChange(event.target.checked)}
            />
            Dusuk guvenli fisleri oncelikli goster
          </label>
          <p className="settings-note">
            Fis tablosunda "Dusuk Guven" filtresi ile guven skoru %90 altindaki fisleri
            goruntuleyebilirsiniz.
          </p>
        </div>
        <div className="settings-card">
          <h3>Veri Saklama</h3>
          <p className="settings-note">
            Fis metin verileri suresiz saklanir. Fis gorselleri 30 gun sonra otomatik silinir (her
            gece 03:00'te).
          </p>
        </div>
        <div className="settings-card">
          <h3>Mobil Yukleme</h3>
          <p className="settings-note">
            Calisanlar musteri kodu ve sifre ile mobil uygulamaya giris yapar; coklu fis fotografi
            tek oturusta yuklenebilir.
          </p>
        </div>
      </div>
    </section>
  );
}
