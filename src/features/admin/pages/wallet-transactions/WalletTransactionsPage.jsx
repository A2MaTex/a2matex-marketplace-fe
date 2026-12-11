import { useMemo, useState } from "react";
import { FiFileText, FiRefreshCw } from "react-icons/fi";
import { MdCheck, MdContentCopy } from "react-icons/md";
import { useSearchParams } from "react-router-dom";
import {
  Alert,
  Button,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  Pagination,
  Select,
  Table,
  TextField,
} from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { formatVndAmount } from "@/features/commerce/model/money";
import {
  WALLET_TRANSACTION_TYPES,
  WALLET_TRANSACTION_TYPE_LABELS,
  USER_WALLET_LABELS,
} from "./model/adminWalletTransactionContract";
import {
  buildLedgerQuery,
  readLedgerFilters,
  validateLedgerFilters,
} from "./model/adminWalletTransactionRequest";
import { useAdminWalletTransactions } from "./hooks/useAdminWalletTransactions";
import frame from "../../components/layout/AdminPage.module.css";
import styles from "./WalletTransactionsPage.module.css";

const positivePage = (value) => {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
};

const shortId = (value) => `${value.slice(0, 8)}…${value.slice(-6)}`;

// Chép bằng textarea tạm: chạy được cả ở http, và chép ĐỦ giá trị chứ không phải phần
// hiển thị. Trả về false nếu trình duyệt cũng không cho — người gọi im lặng thay vì ném
// lỗi trong catch rồi treo cả handler.
const copyViaTextarea = (value) => {
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  try {
    area.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(area);
  }
};

// Id rút gọn cho dễ đọc, nhưng bấm là chép ĐỦ UUID — bảng này tồn tại để đối chiếu với
// bộ lọc "User UUID" ngay phía trên và với database, mà id cắt ngắn thì không tra được gì.
function CopyId({ value, title, className }) {
  const [copied, setCopied] = useState(false);

  // Đường dự phòng dùng textarea tạm chứ KHÔNG bôi đen chính nút: nội dung nút là id đã
  // CẮT NGẮN, bôi đen nó thì người dùng chép ra đúng cái chuỗi vô dụng mà nút này sinh ra
  // để tránh. Cũng không dùng id DOM — một userId xuất hiện ở nhiều dòng nên id sẽ trùng.
  const copy = async () => {
    let ok;
    try {
      await navigator.clipboard.writeText(value);
      ok = true;
    } catch {
      // Clipboard API chỉ có ở ngữ cảnh an toàn (https hoặc localhost).
      ok = copyViaTextarea(value);
    }
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <button
      type="button"
      className={`${styles.copyId} ${className ?? ""}`}
      onClick={copy}
      title={`${title ?? "Copy"}: ${value}`}
      aria-label={`${title ?? "Copy"} ${value}`}
    >
      <span>{shortId(value)}</span>
      {copied ? <MdCheck aria-hidden="true" /> : <MdContentCopy aria-hidden="true" />}
    </button>
  );
}
const typeLabel = (type) => WALLET_TRANSACTION_TYPE_LABELS[type] ?? type;
const titleCase = (value) =>
  value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const TYPE_OPTIONS = [
  { value: "", label: "Any type" },
  ...WALLET_TRANSACTION_TYPES.map((type) => ({ value: type, label: typeLabel(type) })),
];

// Each row carries at most one link back to what caused it.
const REFERENCES = [
  ["orderId", "Order"],
  ["topUpTransactionId", "Top-up"],
  ["withdrawalRequestId", "Withdrawal"],
  ["transferId", "Transfer"],
];

const EMPTY = { userId: "", type: "", from: "", to: "" };

function Account({ entry }) {
  if (entry.systemAccount) {
    return (
      <span className={frame.stack}>
        <strong>{titleCase(entry.systemAccount)}</strong>
        <span className={frame.sub}>System account</span>
      </span>
    );
  }
  if (entry.userId) {
    // Nói rõ VÍ NÀO, không phải "ví người dùng" chung chung: sau spec 014 mỗi người có hai
    // ví, và chỉ ví bán hàng mới rút ra tiền mặt được.
    return (
      <span className={frame.stack}>
        <CopyId value={entry.userId} title="User UUID" className={styles.copyStrong} />
        <span className={frame.sub}>{USER_WALLET_LABELS[entry.userWallet] ?? "User wallet"}</span>
      </span>
    );
  }
  return <span className={frame.sub}>—</span>;
}

function Reference({ entry }) {
  const found = REFERENCES.find(([key]) => entry[key]);
  if (!found) return <span className={frame.sub}>—</span>;
  const [key, label] = found;
  return (
    <span className={frame.stack}>
      <strong>{label}</strong>
      <CopyId value={entry[key]} title={`${label} ID`} className={frame.sub} />
    </span>
  );
}

/** Admin: every coin movement the ledger recorded. Read-only. */
export default function WalletTransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchKey = searchParams.toString();
  const page = positivePage(searchParams.get("page"));
  const applied = useMemo(
    () => readLedgerFilters(new URLSearchParams(searchKey)),
    [searchKey],
  );
  const [filters, setFilters] = useState(applied);
  const [syncedKey, setSyncedKey] = useState(searchKey);
  const [filterError, setFilterError] = useState("");

  // Keep the form in step with the URL (back/forward, clear).
  if (syncedKey !== searchKey) {
    setSyncedKey(searchKey);
    setFilters(applied);
  }

  const urlError = validateLedgerFilters(applied);
  const validFilters = !urlError;
  const query = useMemo(() => buildLedgerQuery({ page, filters: applied }), [page, applied]);
  const ledger = useAdminWalletTransactions({ query, enabled: validFilters });

  const setFilter = (field) => (event) => {
    setFilters((current) => ({ ...current, [field]: event.target.value }));
    setFilterError("");
  };

  const applyFilters = (event) => {
    event.preventDefault();
    const next = { ...filters, userId: filters.userId.trim() };
    const message = validateLedgerFilters(next);
    if (message) {
      setFilterError(message);
      return;
    }
    const params = new URLSearchParams();
    Object.entries(next).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    setFilterError("");
    setSearchParams(params);
  };

  const clearFilters = () => {
    setFilters(EMPTY);
    setFilterError("");
    setSearchParams(new URLSearchParams());
  };

  const changePage = (nextPage) => {
    const next = new URLSearchParams(searchKey);
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    setSearchParams(next);
  };

  const hasFilters = Object.values(applied).some(Boolean);
  const shownError = filterError || urlError;

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title="Wallet transactions"
          description="Every coin movement: top-ups, purchases, publisher earnings, platform fees, grants and withdrawals."
          actions={
            <Button
              variant="secondary"
              leftIcon={<FiRefreshCw />}
              onClick={ledger.refetch}
              loading={ledger.loading}
              disabled={!validFilters}
            >
              Refresh
            </Button>
          }
        />

        <form className={styles.filters} onSubmit={applyFilters} noValidate>
          <TextField
            label="User ID"
            value={filters.userId}
            onChange={setFilter("userId")}
            placeholder="Full user ID"
          />
          <FormField label="Type">
            <Select value={filters.type} options={TYPE_OPTIONS} onChange={setFilter("type")} />
          </FormField>
          <FormField label="From">
            <Input type="date" value={filters.from} onChange={setFilter("from")} />
          </FormField>
          <FormField label="To">
            <Input type="date" value={filters.to} onChange={setFilter("to")} />
          </FormField>
          <div className={styles.filterActions}>
            <Button type="submit">Apply</Button>
            {hasFilters ? (
              <Button variant="ghost" onClick={clearFilters}>
                Clear
              </Button>
            ) : null}
          </div>
        </form>

        {shownError ? (
          <Alert
            tone="danger"
            action={
              urlError && !filterError ? (
                <Button size="sm" variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : null
            }
          >
            {shownError}
          </Alert>
        ) : null}

        <div>
          <Table
            caption="Wallet transactions"
            loading={ledger.loading}
            error={ledger.error?.message}
            onRetry={ledger.error?.retryable ? ledger.refetch : undefined}
            rows={validFilters ? ledger.data.items : []}
            rowKey={(row) => row.id}
            empty={
              <EmptyState
                icon={<FiFileText />}
                title={hasFilters ? "No matches" : "No transactions yet"}
                description={
                  hasFilters ? "Nothing matches these filters." : "Coin movements appear here as they happen."
                }
                action={
                  hasFilters ? (
                    <Button variant="secondary" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            }
            columns={[
              {
                key: "when",
                header: "When",
                render: (entry) => (
                  <span className={styles.nowrap}>
                    {formatCommerceDate(entry.createdAt, { withTime: true })}
                  </span>
                ),
              },
              { key: "account", header: "Account", render: (entry) => <Account entry={entry} /> },
              { key: "type", header: "Type", render: (entry) => typeLabel(entry.type) },
              {
                key: "amount",
                header: "Amount",
                align: "right",
                render: (entry) => (
                  <span
                    className={`${styles.amount} ${
                      entry.direction === "CREDIT" ? styles.credit : styles.debit
                    }`}
                  >
                    {entry.direction === "CREDIT" ? "+" : "−"}
                    {formatVndAmount(entry.amount)}
                  </span>
                ),
              },
              {
                key: "balance",
                header: "Balance after",
                align: "right",
                render: (entry) => <span className={styles.amount}>{formatVndAmount(entry.balanceAfter)}</span>,
              },
              { key: "reference", header: "Linked to", render: (entry) => <Reference entry={entry} /> },
              {
                key: "note",
                header: "Note",
                render: (entry) =>
                  entry.note ? (
                    <span className={styles.note} title={entry.note}>
                      {entry.note}
                    </span>
                  ) : (
                    <span className={frame.sub}>—</span>
                  ),
              },
            ]}
          />
          {validFilters && !ledger.error && ledger.data.totalPages > 1 ? (
            <div className={frame.pagination}>
              <Pagination
                page={ledger.data.page}
                pageCount={ledger.data.totalPages}
                total={ledger.data.totalItems}
                pageSize={ledger.data.pageSize}
                onChange={changePage}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
