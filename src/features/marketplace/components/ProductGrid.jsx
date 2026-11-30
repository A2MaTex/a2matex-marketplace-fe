import { FiPackage, FiSearch } from "react-icons/fi";
import {
  Button,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
} from "@/common/components/ui";
import ProductCard from "./ProductCard";
import styles from "./ProductGrid.module.css";

function ProductSkeleton() {
  return (
    <div className={styles.skeleton} aria-hidden="true">
      <Skeleton height="auto" radius={0} className={styles.skeletonVisual} />
      <div className={styles.skeletonBody}>
        <Skeleton width="70%" height={16} />
        <Skeleton width="40%" height={12} />
        <Skeleton height={12} />
        <Skeleton width="85%" height={12} />
      </div>
    </div>
  );
}

/**
 * Product grid with loading, error, empty and paging states.
 * `data`: { items, page, totalPages, totalItems }
 */
const ProductGrid = ({
  data,
  loading,
  error,
  query,
  onRetry,
  onPageChange,
  onClearQuery,
  emptyTitle = "No published tools yet",
  emptyDescription = "Published products will appear here when they are ready.",
  skeletonCount = 8,
  showPublisher = true,
}) => {
  const hasProducts = data.items.length > 0;

  if (error) {
    return (
      <ErrorState
        title="Products couldn't be loaded"
        message={error.message}
        onRetry={onRetry}
      />
    );
  }

  if (loading && !hasProducts) {
    return (
      <div className={styles.grid} aria-busy="true" aria-label="Loading products">
        {Array.from({ length: skeletonCount }, (_, index) => (
          <ProductSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (!hasProducts) {
    return query ? (
      <EmptyState
        icon={<FiSearch />}
        title={`No tools match “${query}”`}
        description="Try a different product name or a shorter search."
        action={
          onClearQuery ? (
            <Button variant="secondary" onClick={onClearQuery}>
              Clear search
            </Button>
          ) : null
        }
      />
    ) : (
      <EmptyState icon={<FiPackage />} title={emptyTitle} description={emptyDescription} />
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.grid} aria-busy={loading || undefined}>
        {data.items.map((product) => (
          <ProductCard key={product.id} product={product} showPublisher={showPublisher} />
        ))}
      </div>
      {data.totalPages > 1 && (
        <Pagination
          page={data.page}
          pageCount={data.totalPages}
          onChange={(next) => !loading && onPageChange(next)}
        />
      )}
    </div>
  );
};

export default ProductGrid;
