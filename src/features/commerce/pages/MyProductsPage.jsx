import { useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FiArrowUpRight, FiBox, FiDownload, FiLifeBuoy } from "react-icons/fi";
import { Button } from "@/common/components/ui";
import AccountLayout from "@/features/profile/components/account/AccountLayout";
import CommercePagination from "../components/CommercePagination";
import { CommerceEmpty, CommerceError, CommerceLoading } from "../components/CommercePageState";
import EntitlementStatusBadge from "../components/EntitlementStatusBadge";
import { useMyEntitlements } from "../hooks/useMyEntitlements";
import { formatCommerceDate } from "../model/date";
import { buildCommercePageSearch, parseCommercePage } from "../model/pagination";
import styles from "../components/CommercePages.module.css";

const PAGE_SIZE = 12;

const STATUS_COPY = {
  ACTIVE: "Ready to run in the Launcher.",
  EXPIRED: "Access ended. Buy a new plan to keep using it.",
  REVOKED: "Access was revoked. Contact support for help.",
};

const SOURCE_LABEL = {
  ORDER: "Purchased",
  ADMIN_GRANT: "Granted by an administrator",
};

export default function MyProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseCommercePage(searchParams.get("page") ?? "1");
  const entitlements = useMyEntitlements({ page, limit: PAGE_SIZE });
  const normalizedSearch = useMemo(() => buildCommercePageSearch(page), [page]);
  const { data, loading, error } = entitlements;

  useEffect(() => {
    if (normalizedSearch.toString() !== searchParams.toString()) {
      setSearchParams(normalizedSearch, { replace: true });
    }
  }, [normalizedSearch, searchParams, setSearchParams]);

  useEffect(() => {
    if (!loading && !error && page > 1 && (data.totalPages === 0 || page > data.totalPages)) {
      setSearchParams(new URLSearchParams(), { replace: true });
    }
  }, [data.totalPages, error, loading, page, setSearchParams]);

  const changePage = (nextPage) => {
    setSearchParams(buildCommercePageSearch(nextPage));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <AccountLayout>
      <div className={styles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>My products</h2>
          <p className={styles.sectionText}>
            Tools you have access to, including expired and revoked ones. Run them with the
            A2MaTeX Launcher.
          </p>
        </div>
        <Button to="/launcher" variant="secondary" leftIcon={<FiDownload />}>
          Get the Launcher
        </Button>
      </div>

      {loading ? <CommerceLoading label="Loading products" /> : null}
      {!loading && error ? (
        <CommerceError error={error} onRetry={entitlements.refetch} returnTo="/my-products" />
      ) : null}
      {!loading && !error && data.items.length === 0 ? (
        <CommerceEmpty
          title="No products yet"
          message="Tools you buy on the Marketplace appear here."
          actionLabel="Browse Marketplace"
        />
      ) : null}

      {!loading && !error && data.items.length > 0 ? (
        <>
          <ul className={styles.productGrid} aria-label="Your products">
            {data.items.map((entitlement) => {
              const product = entitlement.product;
              const productId = product?.id ?? entitlement.productId;
              const name = product?.name?.trim() || "Unavailable product";
              const publisher = entitlement.publisher?.displayName?.trim() || "Unknown publisher";
              return (
                <li className={styles.productCard} key={entitlement.id}>
                  <div className={styles.productHeader}>
                    <span className={styles.productIcon} aria-hidden="true">
                      <FiBox />
                    </span>
                    <div className={styles.productTitle}>
                      <h3>{name}</h3>
                      <span>{publisher}</span>
                    </div>
                    <EntitlementStatusBadge status={entitlement.status} />
                  </div>

                  <dl className={styles.meta}>
                    <div>
                      <dt>Started</dt>
                      <dd>{formatCommerceDate(entitlement.startsAt)}</dd>
                    </div>
                    <div>
                      <dt>Expires</dt>
                      <dd>
                        {entitlement.expiresAt ? formatCommerceDate(entitlement.expiresAt) : "Never (lifetime)"}
                      </dd>
                    </div>
                  </dl>

                  <p className={styles.cardNote}>{STATUS_COPY[entitlement.status]}</p>

                  <div className={styles.cardFooter}>
                    <span className={styles.muted}>
                      {SOURCE_LABEL[entitlement.grantSource] ?? "Product access"}
                    </span>
                    {entitlement.status === "REVOKED" ? (
                      <span className={styles.muted}>
                        <FiLifeBuoy aria-hidden="true" /> Contact support
                      </span>
                    ) : productId ? (
                      <Link className={styles.link} to={`/products/${productId}`}>
                        {entitlement.status === "ACTIVE" ? "View product" : "Renew"}
                        <FiArrowUpRight aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <CommercePagination
            page={data.page}
            totalPages={data.totalPages}
            loading={loading}
            onPageChange={changePage}
          />
        </>
      ) : null}
    </AccountLayout>
  );
}
