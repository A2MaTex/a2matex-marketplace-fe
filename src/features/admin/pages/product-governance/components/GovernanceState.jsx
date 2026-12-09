import {
  ErrorState as KitErrorState,
  Pagination as KitPagination,
  Skeleton,
} from "@/common/components/ui";
import frame from "../../../components/layout/AdminPage.module.css";

export function LoadingState({ label = "Loading…" }) {
  return (
    <div className={frame.stackLg} aria-busy="true" aria-label={label}>
      <Skeleton height={48} />
      <Skeleton height={180} />
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <KitErrorState
      title={error.status === 403 ? "Permission required" : "Unable to load data"}
      message={error.message}
      onRetry={error.retryable || error.status === 409 ? onRetry : undefined}
    />
  );
}

export function Pagination({ page, totalPages, totalItems, limit = 10, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className={frame.pagination}>
      <KitPagination
        page={page}
        pageCount={totalPages}
        total={totalItems}
        pageSize={limit}
        onChange={onChange}
      />
    </div>
  );
}
