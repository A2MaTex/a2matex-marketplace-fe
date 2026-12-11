import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiCreditCard,
  FiDollarSign,
  FiPercent,
  FiShoppingBag,
  FiTrendingUp,
} from "react-icons/fi";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Pagination,
  StatCard,
  StatusBadge,
  Table,
  useToast,
} from "@/common/components/ui";
import { useAuthStore } from "@/features/auth/store/authStore";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { formatBalance } from "@/features/commerce/model/money";
import { earningsApi } from "./api/earningsApi";
import {
  formatRate,
  maskAccountNumber,
  parseEarningsPage,
  parseEarningsSummary,
  parseWithdrawalMutation,
  parseWithdrawalPage,
} from "./model/earningsContract";
import { toEarningsError } from "./model/earningsError";
import { useApiResource } from "./hooks/useApiResource";
import RequestWithdrawalDialog from "./RequestWithdrawalDialog";
import frame from "../PublisherPage.module.css";
import work from "../PublisherWorkPage.module.css";
import styles from "./EarningsPage.module.css";

const PAGE_SIZE = 10;
const emptyPage = { items: [], totalItems: 0, page: 1, pageSize: PAGE_SIZE, totalPages: 0 };
const TABS = { SALES: "sales", WITHDRAWALS: "withdrawals" };

const vnd = (value) => `${formatBalance(value)} VND`;

function WithdrawalDetails({ withdrawal }) {
  if (withdrawal.status === "REJECTED" && withdrawal.rejectionReason) {
    return <span className={styles.reason}>{withdrawal.rejectionReason}</span>;
  }
  if (withdrawal.status === "PAID" && withdrawal.bankTransferRef) {
    return <span className={styles.muted}>Transfer ref {withdrawal.bankTransferRef}</span>;
  }
  if (withdrawal.processedAt) {
    return <span className={styles.muted}>Updated {formatCommerceDate(withdrawal.processedAt)}</span>;
  }
  return <span className={styles.muted}>Waiting for admin review</span>;
}

/** Publisher earnings (paid sales) and withdrawals to a bank account. */
export default function EarningsPage() {
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  // Only the sales wallet can be withdrawn; top-ups stay in the purchase wallet.
  const balance = user?.earningBalance ?? "0";
  const [tab, setTab] = useState(TABS.SALES);
  const [salesPage, setSalesPage] = useState(1);
  const [withdrawalPage, setWithdrawalPage] = useState(1);
  const [requestOpen, setRequestOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const summary = useApiResource(
    (signal) => earningsApi.getSummary({ signal }).then((r) => parseEarningsSummary(r.data)),
    [],
    { errorMessage: "Unable to load your earnings summary." },
  );
  const sales = useApiResource(
    (signal) =>
      earningsApi
        .getEarnings({ page: salesPage, limit: PAGE_SIZE, signal })
        .then((r) => parseEarningsPage(r.data)),
    [salesPage],
    { initialData: emptyPage, errorMessage: "Unable to load your sales." },
  );
  const withdrawals = useApiResource(
    (signal) =>
      earningsApi
        .getMyWithdrawals({ page: withdrawalPage, limit: PAGE_SIZE, signal })
        .then((r) => parseWithdrawalPage(r.data)),
    [withdrawalPage],
    { initialData: emptyPage, errorMessage: "Unable to load your withdrawals." },
  );

  const setEarningBalance = (next) => {
    const store = useAuthStore.getState();
    if (store.user) store.setUser({ ...store.user, earningBalance: next });
  };

  const onCreated = (withdrawal) => {
    setRequestOpen(false);
    setEarningBalance(withdrawal.earningBalanceAfter);
    setTab(TABS.WITHDRAWALS);
    setWithdrawalPage(1);
    withdrawals.refetch();
    toast.success("Withdrawal requested", `${vnd(withdrawal.amount)} is on hold until an admin pays it.`);
  };

  const confirmCancel = async () => {
    setCancelling(true);
    try {
      const response = await earningsApi.cancelWithdrawal(cancelTarget.id);
      const result = parseWithdrawalMutation(response.data);
      setEarningBalance(result.earningBalanceAfter);
      withdrawals.refetch();
      toast.success("Withdrawal cancelled", `${vnd(result.amount)} is back in your sales earnings.`);
      setCancelTarget(null);
    } catch (error) {
      toast.error("Could not cancel", toEarningsError(error, "Please try again.").message);
    } finally {
      setCancelling(false);
    }
  };

  const s = summary.data;

  return (
    <div className={`${work.page} publisher-surface-flat`}>
      <header className={work.pageHeader}>
        <div>
          <p className={work.eyebrow}>Money</p>
          <h1>Earnings & payouts</h1>
          <span>What your tools have earned, and the money you have moved to your bank account.</span>
        </div>
        <div className={work.headerActions}>
          <button type="button" className={work.primaryButton} onClick={() => setRequestOpen(true)}>
            <FiArrowUpRight aria-hidden="true" /> Request withdrawal
          </button>
        </div>
      </header>

      <section className={work.toolbar} aria-label="Earnings sections">
        <div className={work.filters}>
          {[
            { id: TABS.SALES, label: "Sales", resource: sales },
            { id: TABS.WITHDRAWALS, label: "Withdrawals", resource: withdrawals },
          ].map(({ id, label, resource }) => (
            <button
              type="button"
              key={id}
              className={tab === id ? work.filterActive : ""}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
            >
              {label}
              {resource.loading ? null : <span className={work.filterCount}>{resource.data.totalItems}</span>}
            </button>
          ))}
        </div>
      </section>

      <div className={work.body}>
        <div className={frame.stats}>
          <StatCard
            label="Withdrawable balance"
            value={vnd(balance)}
            hint="Sales earnings, ready to withdraw"
            icon={<FiCreditCard />}
          />
          <StatCard
            label="Net earnings"
            value={s ? vnd(s.netAmount) : "—"}
            hint="After platform fees"
            icon={<FiTrendingUp />}
            loading={summary.loading}
          />
          <StatCard
            label="Gross sales"
            value={s ? vnd(s.grossAmount) : "—"}
            hint={s ? `${s.orderCount} ${s.orderCount === 1 ? "sale" : "sales"}` : undefined}
            icon={<FiShoppingBag />}
            loading={summary.loading}
          />
          <StatCard
            label="Platform fees"
            value={s ? vnd(s.commissionAmount) : "—"}
            icon={<FiPercent />}
            loading={summary.loading}
          />
        </div>
        {summary.error ? <p className={styles.inlineError}>{summary.error.message}</p> : null}

        <section aria-label={tab === TABS.SALES ? "Sales" : "Withdrawals"}>
            {tab === TABS.SALES ? (
              <>
                <Table
                  caption="Paid sales"
                  loading={sales.loading}
                  error={sales.error?.message}
                  onRetry={sales.refetch}
                  rows={sales.data.items}
                  rowKey={(row) => row.orderId}
                  empty={
                    <EmptyState
                      icon={<FiDollarSign />}
                      title="No sales yet"
                      description="When a customer buys one of your tools, the sale shows up here."
                      action={
                        <Button to="/publisher/products" variant="secondary" size="sm">
                          Go to products
                        </Button>
                      }
                    />
                  }
                  columns={[
                    {
                      key: "paidAt",
                      header: "Paid",
                      render: (row) => formatCommerceDate(row.paidAt, { withTime: true }),
                    },
                    {
                      key: "product",
                      header: "Product",
                      render: (row) => (
                        <Link className={styles.link} to={`/publisher/products/${row.productId}`}>
                          {row.productName || "Untitled product"}
                        </Link>
                      ),
                    },
                    { key: "total", header: "Sale", align: "right", mono: true, render: (row) => formatBalance(row.totalAmount) },
                    {
                      key: "fee",
                      header: "Platform fee",
                      align: "right",
                      mono: true,
                      render: (row) => (
                        <span className={styles.muted}>
                          −{formatBalance(row.commissionAmount)} ({formatRate(row.commissionRateBps)})
                        </span>
                      ),
                    },
                    {
                      key: "net",
                      header: "You earned",
                      align: "right",
                      mono: true,
                      render: (row) => <strong className={styles.credit}>+{formatBalance(row.publisherAmount)}</strong>,
                    },
                  ]}
                />
                {sales.data.totalPages > 1 ? (
                  <div className={styles.pagination}>
                    <Pagination
                      page={sales.data.page}
                      pageCount={sales.data.totalPages}
                      total={sales.data.totalItems}
                      pageSize={PAGE_SIZE}
                      onChange={setSalesPage}
                    />
                  </div>
                ) : null}
              </>
            ) : (
              <>
                <Table
                  caption="Withdrawal requests"
                  loading={withdrawals.loading}
                  error={withdrawals.error?.message}
                  onRetry={withdrawals.refetch}
                  rows={withdrawals.data.items}
                  rowKey={(row) => row.id}
                  empty={
                    <EmptyState
                      icon={<FiArrowUpRight />}
                      title="No withdrawals yet"
                      description="Request a withdrawal to move your balance to a bank account."
                      action={
                        <Button size="sm" onClick={() => setRequestOpen(true)}>
                          Request withdrawal
                        </Button>
                      }
                    />
                  }
                  columns={[
                    {
                      key: "createdAt",
                      header: "Requested",
                      render: (row) => formatCommerceDate(row.createdAt, { withTime: true }),
                    },
                    { key: "amount", header: "Amount", align: "right", mono: true, render: (row) => formatBalance(row.amount) },
                    {
                      key: "bank",
                      header: "Bank account",
                      render: (row) => (
                        <span className={styles.bank}>
                          <span>{row.bankName}</span>
                          <span className={styles.muted}>
                            {maskAccountNumber(row.bankAccountNumber)} · {row.bankAccountHolder}
                          </span>
                        </span>
                      ),
                    },
                    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
                    { key: "details", header: "Details", render: (row) => <WithdrawalDetails withdrawal={row} /> },
                    {
                      key: "actions",
                      header: <span className="visually-hidden">Actions</span>,
                      align: "right",
                      render: (row) =>
                        row.status === "PENDING" ? (
                          <Button variant="ghost" size="sm" onClick={() => setCancelTarget(row)}>
                            Cancel
                          </Button>
                        ) : null,
                    },
                  ]}
                />
                {withdrawals.data.totalPages > 1 ? (
                  <div className={styles.pagination}>
                    <Pagination
                      page={withdrawals.data.page}
                      pageCount={withdrawals.data.totalPages}
                      total={withdrawals.data.totalItems}
                      pageSize={PAGE_SIZE}
                      onChange={setWithdrawalPage}
                    />
                  </div>
                ) : null}
              </>
            )}
        </section>
        <p className={work.footnote}>
          Amounts are in VND. Withdrawals are paid by bank transfer after an admin approves them; you
          can send one request every 24 hours.
        </p>
      </div>

      <RequestWithdrawalDialog
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        balance={balance}
        onCreated={onCreated}
      />
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
        loading={cancelling}
        tone="danger"
        title="Cancel this withdrawal?"
        description={
          cancelTarget
            ? `${vnd(cancelTarget.amount)} will go back to your sales earnings. You can request a new withdrawal later.`
            : undefined
        }
        confirmLabel="Cancel withdrawal"
        cancelLabel="Keep it"
      />
    </div>
  );
}
