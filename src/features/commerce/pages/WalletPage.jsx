import { useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowDownLeft, FiArrowUpRight, FiCreditCard } from "react-icons/fi";
import { EmptyState, Pagination, Table } from "@/common/components/ui";
import AccountLayout from "@/features/profile/components/account/AccountLayout";
import { CommerceError } from "../components/CommercePageState";
import { useMyWalletTransactions } from "../hooks/useMyWalletTransactions";
import { formatCommerceDate } from "../model/date";
import { formatBalance } from "../model/money";
import { WALLET_TYPE_LABELS } from "../model/walletContract";
import styles from "./WalletPage.module.css";

const PAGE_SIZE = 20;

function TransactionDetails({ transaction }) {
  if (transaction.note) return <span className={styles.note}>{transaction.note}</span>;
  if (transaction.orderId) {
    return (
      <Link className={styles.link} to={`/orders/${transaction.orderId}`}>
        View order
      </Link>
    );
  }
  if (transaction.topUpTransactionId) return <span className={styles.note}>Bank transfer (VietQR)</span>;
  return <span className={styles.note}>—</span>;
}

/** The signed-in user's balance history: top-ups, purchases, earnings and withdrawals. */
export default function WalletPage() {
  const [page, setPage] = useState(1);
  const wallet = useMyWalletTransactions({ page, limit: PAGE_SIZE });
  const { data, loading, error } = wallet;

  return (
    <AccountLayout onBalanceChanged={wallet.refetch}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Wallet history</h2>
          <p className={styles.text}>
            Every change to your balance. Top up with a bank transfer, then pay for tools from
            your balance.
          </p>
        </div>
        {!loading && !error ? (
          <span className={styles.count}>
            {data.totalItems} {data.totalItems === 1 ? "transaction" : "transactions"}
          </span>
        ) : null}
      </div>

      {error?.status === 401 ? (
        <CommerceError error={error} returnTo="/wallet" />
      ) : (
        <Table
          caption="Wallet transactions"
          loading={loading}
          error={error ? error.message : undefined}
          onRetry={wallet.refetch}
          rows={data.items}
          empty={
            <EmptyState
              icon={<FiCreditCard />}
              title="No transactions yet"
              description="Top-ups and purchases will appear here."
            />
          }
          columns={[
            {
              key: "createdAt",
              header: "Date",
              render: (tx) => formatCommerceDate(tx.createdAt, { withTime: true }),
            },
            {
              key: "type",
              header: "Type",
              render: (tx) => (
                <span className={styles.type}>
                  <span
                    className={`${styles.typeIcon} ${tx.direction === "CREDIT" ? styles.credit : styles.debit}`}
                    aria-hidden="true"
                  >
                    {tx.direction === "CREDIT" ? <FiArrowDownLeft /> : <FiArrowUpRight />}
                  </span>
                  {WALLET_TYPE_LABELS[tx.type] ?? tx.type}
                </span>
              ),
            },
            { key: "details", header: "Details", render: (tx) => <TransactionDetails transaction={tx} /> },
            {
              key: "amount",
              header: "Amount",
              align: "right",
              mono: true,
              render: (tx) => (
                <span className={tx.direction === "CREDIT" ? styles.amountCredit : styles.amountDebit}>
                  {tx.direction === "CREDIT" ? "+" : "−"}
                  {formatBalance(tx.amount)}
                  <span className="visually-hidden">
                    {tx.direction === "CREDIT" ? " added" : " deducted"}
                  </span>
                </span>
              ),
            },
            {
              key: "balanceAfter",
              header: "Balance after",
              align: "right",
              mono: true,
              render: (tx) => formatBalance(tx.balanceAfter),
            },
          ]}
        />
      )}

      {!loading && !error && data.totalPages > 1 ? (
        <div className={styles.pagination}>
          <Pagination
            page={data.page}
            pageCount={data.totalPages}
            total={data.totalItems}
            pageSize={PAGE_SIZE}
            onChange={(next) => {
              setPage(next);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      ) : null}

      <p className={styles.footnote}>Amounts are in VND.</p>
    </AccountLayout>
  );
}
