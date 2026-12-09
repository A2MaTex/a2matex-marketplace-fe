import { useState } from "react";
import { FiArrowUpRight, FiCheckCircle, FiClock, FiCreditCard } from "react-icons/fi";
import {
  Button,
  EmptyState,
  PageHeader,
  Pagination,
  StatCard,
  StatusBadge,
  Table,
  TabPanel,
  Tabs,
  useToast,
} from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { formatBalance } from "@/features/commerce/model/money";
import { maskAccountNumber } from "@/features/publisher/pages/earnings/model/earningsContract";
import { useApiResource } from "@/features/publisher/pages/earnings/hooks/useApiResource";
import { adminWithdrawalApi } from "./api/adminWithdrawalApi";
import { parseAdminWithdrawalPage, withdrawalActions } from "./model/adminWithdrawalContract";
import WithdrawalActionDialog from "./WithdrawalActionDialog";
import frame from "../../components/layout/AdminPage.module.css";
import styles from "./AdminWithdrawalsPage.module.css";

const PAGE_SIZE = 10;
const emptyPage = { items: [], totalItems: 0, page: 1, pageSize: PAGE_SIZE, totalPages: 0 };

const FILTERS = [
  { id: "PENDING", label: "To review" },
  { id: "APPROVED", label: "To pay" },
  { id: "PAID", label: "Paid" },
  { id: "REJECTED", label: "Rejected" },
  { id: "CANCELLED", label: "Cancelled" },
  { id: "ALL", label: "All" },
];

const EMPTY_COPY = {
  PENDING: "No requests are waiting for review.",
  APPROVED: "No approved requests are waiting for a bank transfer.",
  PAID: "No withdrawals have been paid yet.",
  REJECTED: "No withdrawals have been rejected.",
  CANCELLED: "No publisher has cancelled a request.",
  ALL: "Publishers have not requested any withdrawals yet.",
};

const DONE_TOAST = {
  approve: ["Withdrawal approved", "Transfer the money, then mark the request as paid."],
  reject: ["Withdrawal rejected", "The amount is back in the publisher's balance."],
  markPaid: ["Marked as paid", "The publisher can now see the transfer reference."],
};

const count = (status) => (signal) =>
  adminWithdrawalApi
    .list({ page: 1, limit: 1, status, signal })
    .then((r) => parseAdminWithdrawalPage(r.data).totalItems);

function Details({ row }) {
  if (row.status === "REJECTED" && row.rejectionReason) {
    return <span className={styles.reason}>{row.rejectionReason}</span>;
  }
  if (row.status === "PAID" && row.bankTransferRef) {
    return <span className={styles.muted}>Ref {row.bankTransferRef}</span>;
  }
  if (row.status === "CANCELLED") {
    return <span className={styles.muted}>Cancelled by the publisher</span>;
  }
  if (row.processedAt) {
    return <span className={styles.muted}>Updated {formatCommerceDate(row.processedAt)}</span>;
  }
  return <span className={styles.muted}>—</span>;
}

/** Admin: review publisher withdrawal requests and record bank transfers. */
export default function AdminWithdrawalsPage() {
  const toast = useToast();
  const [filter, setFilter] = useState("PENDING");
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const [action, setAction] = useState(null);
  const [version, setVersion] = useState(0);

  const pending = useApiResource(count("PENDING"), [version]);
  const approved = useApiResource(count("APPROVED"), [version]);
  const paid = useApiResource(count("PAID"), [version]);
  const list = useApiResource(
    (signal) =>
      adminWithdrawalApi
        .list({ page, limit: PAGE_SIZE, status: filter === "ALL" ? undefined : filter, signal })
        .then((r) => parseAdminWithdrawalPage(r.data)),
    [filter, page, version],
    { initialData: emptyPage, errorMessage: "Unable to load withdrawals." },
  );

  const open = (row, next) => {
    setTarget(row);
    setAction(next);
  };

  const onDone = (_updated, done) => {
    setTarget(null);
    setAction(null);
    setVersion((v) => v + 1);
    const [title, body] = DONE_TOAST[done];
    toast.success(title, body);
  };

  const changeFilter = (next) => {
    setFilter(next);
    setPage(1);
  };

  const countOf = (resource) => (resource.loading || resource.error ? null : resource.data);

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title="Withdrawals"
          description="Publishers turn their balance into a bank transfer. Review each request, send the money, then record the transfer."
          actions={
            <Button variant="secondary" to="/admin/wallet-transactions" leftIcon={<FiCreditCard />}>
              Wallet transactions
            </Button>
          }
        />

        <div className={frame.stats3}>
          <StatCard
            label="To review"
            value={countOf(pending) ?? "—"}
            hint="Pending requests"
            icon={<FiClock />}
            loading={pending.loading}
          />
          <StatCard
            label="To pay"
            value={countOf(approved) ?? "—"}
            hint="Approved, waiting for a transfer"
            icon={<FiArrowUpRight />}
            loading={approved.loading}
          />
          <StatCard
            label="Paid"
            value={countOf(paid) ?? "—"}
            hint="Transfers recorded"
            icon={<FiCheckCircle />}
            loading={paid.loading}
          />
        </div>

        <div>
          <Tabs
            id="withdrawal-filters"
            label="Withdrawal status"
            value={filter}
            onChange={changeFilter}
            items={FILTERS.map((item) => ({
              ...item,
              count:
                item.id === "PENDING"
                  ? countOf(pending)
                  : item.id === "APPROVED"
                    ? countOf(approved)
                    : undefined,
            }))}
          />
          <TabPanel tabsId="withdrawal-filters" id={filter} className={styles.panel}>
            <Table
              caption="Withdrawal requests"
              loading={list.loading}
              error={list.error?.message}
              onRetry={list.refetch}
              rows={list.data.items}
              rowKey={(row) => row.id}
              empty={
                <EmptyState
                  icon={<FiArrowUpRight />}
                  title="Nothing here"
                  description={EMPTY_COPY[filter]}
                />
              }
              columns={[
                {
                  key: "createdAt",
                  header: "Requested",
                  render: (row) => formatCommerceDate(row.createdAt, { withTime: true }),
                },
                {
                  key: "publisher",
                  header: "Publisher",
                  render: (row) => (
                    <span className={styles.stack}>
                      <span>{row.publisher.fullName}</span>
                      {row.publisher.email ? (
                        <span className={styles.sub}>{row.publisher.email}</span>
                      ) : null}
                    </span>
                  ),
                },
                {
                  key: "amount",
                  header: "Amount (VND)",
                  align: "right",
                  mono: true,
                  render: (row) => formatBalance(row.amount),
                },
                {
                  key: "bank",
                  header: "Bank account",
                  render: (row) => (
                    <span className={styles.stack}>
                      <span>{row.bankName}</span>
                      <span className={styles.sub}>
                        {maskAccountNumber(row.bankAccountNumber)} · {row.bankAccountHolder}
                      </span>
                    </span>
                  ),
                },
                { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
                { key: "details", header: "Details", render: (row) => <Details row={row} /> },
                {
                  key: "actions",
                  header: <span className="visually-hidden">Actions</span>,
                  align: "right",
                  render: (row) => {
                    const can = withdrawalActions(row.status);
                    if (!can.approve && !can.markPaid && !can.reject) return null;
                    return (
                      <span className={styles.actions}>
                        {can.approve ? (
                          <Button size="sm" onClick={() => open(row, "approve")}>
                            Approve
                          </Button>
                        ) : null}
                        {can.markPaid ? (
                          <Button size="sm" onClick={() => open(row, "markPaid")}>
                            Mark paid
                          </Button>
                        ) : null}
                        {can.reject ? (
                          <Button size="sm" variant="ghost" onClick={() => open(row, "reject")}>
                            Reject
                          </Button>
                        ) : null}
                      </span>
                    );
                  },
                },
              ]}
            />
            {list.data.totalPages > 1 ? (
              <div className={styles.pagination}>
                <Pagination
                  page={list.data.page}
                  pageCount={list.data.totalPages}
                  total={list.data.totalItems}
                  pageSize={PAGE_SIZE}
                  onChange={setPage}
                />
              </div>
            ) : null}
          </TabPanel>
        </div>
        <p className={styles.footnote}>
          The amount leaves the publisher's balance when they send the request. Rejecting a pending
          or approved request returns it; a paid request cannot be changed.
        </p>
      </div>

      <WithdrawalActionDialog
        withdrawal={target}
        action={action}
        onClose={() => {
          setTarget(null);
          setAction(null);
        }}
        onDone={onDone}
      />
    </div>
  );
}
