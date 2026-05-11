import {
  ArrowUpDown,
  CheckCheck,
  Search,
  Settings,
  X
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  bulkApproveReceipts,
  fetchCompanyReceipts,
  saveReceipt,
  type CompanyRow,
  type ReceiptListFilters,
  type ReceiptRow,
  type UpdateReceiptInput
} from "../api";
import { AccountCodeSettings } from "./AccountCodeSettings";
import { ReceiptEditModal } from "./ReceiptEditModal";
import { SkeletonTable } from "./Spinner";
import { useToast } from "./Toast";

interface ReceiptApprovalPanelProps {
  company: CompanyRow;
  month: string;
  onReceiptChanged: () => void;
}

type QuickFilter = "all" | "low_confidence" | "missing_code";

type SortField =
  | "created_at"
  | "receipt_date"
  | "vendor_vkn"
  | "total_amount"
  | "category"
  | "account_code"
  | "status";
type SortDir = "asc" | "desc";

const PAGE_SIZE = 20;

function formatUploadDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { dateText: "-", timeText: "" };
  }

  return {
    dateText: date.toLocaleDateString("sv-SE"),
    timeText: date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })
  };
}

function hasMissingKdv(receipt: ReceiptRow) {
  return receipt.tax_amount <= 0 || receipt.tax_rate <= 0;
}

function isLowConfidence(receipt: ReceiptRow) {
  return (receipt.confidence_score ?? 0) < 90;
}

function statusLabel(receipt: ReceiptRow) {
  if (hasMissingKdv(receipt)) return "Eksik Kod";
  if (isLowConfidence(receipt)) return "Dusuk Guven";
  return null;
}

function statusPillClass(receipt: ReceiptRow) {
  if (hasMissingKdv(receipt)) return "status inactive";
  return "status";
}

function rowClass(receipt: ReceiptRow) {
  if (hasMissingKdv(receipt) || isLowConfidence(receipt)) return "pending-row";
  return "";
}

export function ReceiptApprovalPanel({ company, month, onReceiptChanged }: ReceiptApprovalPanelProps) {
  const [receipts, setReceipts] = useState<ReceiptRow[]>([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, total_pages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingReceipt, setEditingReceipt] = useState<ReceiptRow | null>(null);
  const [filter, setFilter] = useState<QuickFilter>("all");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkApproving, setBulkApproving] = useState(false);
  const loadSequence = useRef(0);
  const { toast } = useToast();

  const filters = useMemo<ReceiptListFilters>(() => {
    const base: ReceiptListFilters = { month, limit: PAGE_SIZE, page: pagination.page };
    if (filter === "low_confidence") base.low_confidence = true;
    if (filter === "missing_code") base.missing_kdv = true;
    return base;
  }, [filter, month, pagination.page]);

  const sortReceipts = useCallback(
    (list: ReceiptRow[]) => {
      return [...list].sort((a, b) => {
        let comp = 0;
        const av = a[sortField];
        const bv = b[sortField];
        if (av == null && bv == null) comp = 0;
        else if (av == null) comp = 1;
        else if (bv == null) comp = -1;
        else if (typeof av === "number" && typeof bv === "number") comp = av - bv;
        else comp = String(av).localeCompare(String(bv), "tr");
        return sortDir === "desc" ? -comp : comp;
      });
    },
    [sortField, sortDir]
  );

  const filteredReceipts = useMemo(() => {
    let list = receipts;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.receipt_no.toLowerCase().includes(q) ||
          r.vendor_vkn.includes(q) ||
          r.category.toLowerCase().includes(q) ||
          (r.account_code ?? "").toLowerCase().includes(q)
      );
    }
    return sortReceipts(list);
  }, [receipts, search, sortReceipts]);

  function toggleSort(field: SortField) {
    setSortField((prev) => {
      if (prev === field) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      } else {
        setSortDir("asc");
      }
      return field;
    });
  }

  function sortIndicator(field: SortField) {
    if (sortField !== field) return <span className="sort-indicator">↕</span>;
    return <span className="sort-indicator active">{sortDir === "asc" ? "↑" : "↓"}</span>;
  }

  async function loadReceipts() {
    const sequence = loadSequence.current + 1;
    loadSequence.current = sequence;
    setLoading(true);
    setError(null);
    setSelectedIds(new Set());

    try {
      const result = await fetchCompanyReceipts(company.id, filters);
      if (loadSequence.current !== sequence) return;
      setReceipts(result.receipts);
      setPagination(result.pagination);
    } catch (caught) {
      if (loadSequence.current !== sequence) return;
      setError(caught instanceof Error ? caught.message : "Fisler yuklenemedi.");
    } finally {
      if (loadSequence.current === sequence) setLoading(false);
    }
  }

  useEffect(() => {
    void loadReceipts();
  }, [company.id, filters]);

  useEffect(() => {
    setSearch("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [company.id]);

  async function handleSave(input: ReceiptRow) {
    const payload: UpdateReceiptInput = {
      receipt_date: input.receipt_date,
      receipt_no: input.receipt_no,
      vendor_vkn: input.vendor_vkn,
      total_amount: input.total_amount,
      tax_amount: input.tax_amount,
      tax_rate: input.tax_rate,
      category: input.category,
      account_code: input.account_code,
      persist_account_code: (input as ReceiptRow & { persist_account_code?: boolean }).persist_account_code
    };
    const result = await saveReceipt(input.id, payload);
    setReceipts((current) => current.map((r) => (r.id === result.receipt.id ? result.receipt : r)));
    setEditingReceipt(null);
    toast("Fis verisi kaydedildi.");
    onReceiptChanged();
  }

  async function handleBulkApprove() {
    if (selectedIds.size === 0) return;
    setBulkApproving(true);
    setError(null);
    try {
      const result = await bulkApproveReceipts(Array.from(selectedIds));
      setSelectedIds(new Set());
      toast(`${result.approved_count} fis onaylandi.`);
      if (result.skipped_count > 0) toast(`${result.skipped_count} fis onaylanamadi.`, "warning");
      await loadReceipts();
      onReceiptChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Toplu onaylama basarisiz.");
    } finally {
      setBulkApproving(false);
    }
  }

  function toggleSelect(receiptId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(receiptId)) next.delete(receiptId);
      else next.add(receiptId);
      return next;
    });
  }

  function toggleAll() {
    const eligible = filteredReceipts.filter((r) => r.status === "pending");
    if (selectedIds.size === eligible.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(eligible.map((r) => r.id)));
    }
  }

  function setPage(page: number) {
    setPagination((prev) => ({ ...prev, page }));
  }

  const pages = Array.from({ length: pagination.total_pages }, (_, i) => i + 1);
  const eligibleForBulk = filteredReceipts.filter((r) => r.status === "pending");

  return (
    <div className="approval-panel">
      <div className="filter-bar-row">
        <div className="filter-chips">
          {(
            [
              ["all", "Tum Fisler"],
              ["low_confidence", "Dusuk Guven"],
              ["missing_code", "Eksik Kod"]
            ] as [QuickFilter, string][]
          ).map(([value, label]) => (
            <button
              className={filter === value ? "filter-chip active" : "filter-chip"}
              key={value}
              type="button"
              onClick={() => {
                setFilter(value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="search-wrapper">
          <Search size={16} />
          <input
            className="search-input"
            type="text"
            placeholder="Fis no, VKN, kategori ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search ? (
            <button
              className="icon-button"
              type="button"
              style={{ position: "absolute", right: 4, width: 28, height: 28 }}
              onClick={() => setSearch("")}
              aria-label="Aramayi temizle"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>
        <button
          className="secondary-link"
          type="button"
          onClick={() => setSettingsOpen((v) => !v)}
        >
          <Settings size={16} />
          Hesap Kodlari
        </button>
      </div>

      {settingsOpen ? <AccountCodeSettings company={company} onChanged={loadReceipts} /> : null}

      {error ? (
        <div className="error-message">
          {error}
          <button className="secondary-link" type="button" onClick={loadReceipts} style={{ marginLeft: 12 }}>
            Tekrar Dene
          </button>
        </div>
      ) : null}

      {selectedIds.size > 0 ? (
        <div className="bulk-bar">
          <span>{selectedIds.size} fis secildi</span>
          <button className="primary-button" type="button" onClick={handleBulkApprove} disabled={bulkApproving}>
            <CheckCheck size={16} />
            {bulkApproving ? "Onaylaniyor..." : "Toplu Onayla"}
          </button>
          <button className="secondary-link" type="button" onClick={() => setSelectedIds(new Set())}>
            <X size={16} />
            Secimi Temizle
          </button>
        </div>
      ) : null}

      {loading ? (
        <SkeletonTable rows={5} cols={9} />
      ) : filteredReceipts.length === 0 ? (
        <div className="empty-state">Bu filtreye uygun fis yok.</div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.size > 0 && selectedIds.size === eligibleForBulk.length}
                      onChange={toggleAll}
                      aria-label="Tumunu sec"
                    />
                  </th>
                  <th className="sortable" onClick={() => toggleSort("created_at")}>
                    Yukleme Tarihi {sortIndicator("created_at")}
                  </th>
                  <th className="sortable" onClick={() => toggleSort("receipt_date")}>
                    Fis Tarihi {sortIndicator("receipt_date")}
                  </th>
                  <th>Fis No</th>
                  <th className="sortable" onClick={() => toggleSort("vendor_vkn")}>
                    VKN {sortIndicator("vendor_vkn")}
                  </th>
                  <th className="sortable" onClick={() => toggleSort("total_amount")}>
                    Tutar {sortIndicator("total_amount")}
                  </th>
                  <th className="sortable" onClick={() => toggleSort("category")}>
                    Kategori {sortIndicator("category")}
                  </th>
                  <th className="sortable" onClick={() => toggleSort("account_code")}>
                    Hesap Kodu {sortIndicator("account_code")}
                  </th>
                  <th className="sortable" onClick={() => toggleSort("status")}>
                    Durum {sortIndicator("status")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredReceipts.map((receipt) => (
                  <tr
                    className={`receipt-row ${rowClass(receipt)}${selectedIds.has(receipt.id) ? " selected-row" : ""}`}
                    key={receipt.id}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(receipt.id)}
                        onChange={() => toggleSelect(receipt.id)}
                        aria-label={`Fis ${receipt.receipt_no} sec`}
                      />
                    </td>
                    <td onClick={() => setEditingReceipt(receipt)}>
                      {(() => {
                        const formatted = formatUploadDate(receipt.created_at);
                        return (
                          <span className="upload-date-cell">
                            <span className="upload-date-main">{formatted.dateText}</span>
                            <span className="upload-date-time">{formatted.timeText}</span>
                          </span>
                        );
                      })()}
                    </td>
                    <td onClick={() => setEditingReceipt(receipt)}>{receipt.receipt_date}</td>
                    <td onClick={() => setEditingReceipt(receipt)}>{receipt.receipt_no}</td>
                    <td onClick={() => setEditingReceipt(receipt)}>{receipt.vendor_vkn}</td>
                    <td onClick={() => setEditingReceipt(receipt)}>{receipt.total_amount.toFixed(2)} TL</td>
                    <td onClick={() => setEditingReceipt(receipt)}>{receipt.category}</td>
                    <td onClick={() => setEditingReceipt(receipt)}>{receipt.account_code ?? "-"}</td>
                    <td onClick={() => setEditingReceipt(receipt)}>
                      {statusLabel(receipt) ? (
                        <span className={statusPillClass(receipt)}>{statusLabel(receipt)}</span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.total_pages > 1 ? (
            <div className="pagination">
              <button type="button" disabled={pagination.page <= 1} onClick={() => setPage(pagination.page - 1)}>
                ←
              </button>
              {pages.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={p === pagination.page ? "active" : ""}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                disabled={pagination.page >= pagination.total_pages}
                onClick={() => setPage(pagination.page + 1)}
              >
                →
              </button>
              <span className="pagination-info">
                {pagination.total} fis, {pagination.page}/{pagination.total_pages} sayfa
              </span>
            </div>
          ) : null}
        </>
      )}

      <ReceiptEditModal
        receipt={editingReceipt}
        onClose={() => setEditingReceipt(null)}
        onSave={handleSave}
      />
    </div>
  );
}
