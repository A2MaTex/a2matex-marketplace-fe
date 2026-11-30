import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { FiX } from "react-icons/fi";
import HeroSection from "../../components/HeroSection";
import ProductGrid from "../../components/ProductGrid";
import SearchBar from "../../components/SearchBar";
import { useMarketplaceProducts } from "../../hooks/useMarketplaceProducts";
import styles from "./Marketplace.module.css";

const PAGE_LIMIT = 12;

const parsePage = (value) => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

const Marketplace = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawQuery = searchParams.get("q") ?? "";
  const query = rawQuery.trim().slice(0, 100);
  const page = parsePage(searchParams.get("page") ?? "1");
  const productsState = useMarketplaceProducts({ page, limit: PAGE_LIMIT, q: query });
  const { data, loading, error } = productsState;

  const normalizedSearch = useMemo(() => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    if (page > 1) next.set("page", String(page));
    return next;
  }, [page, query]);

  useEffect(() => {
    if (normalizedSearch.toString() !== searchParams.toString()) {
      setSearchParams(normalizedSearch, { replace: true });
    }
  }, [normalizedSearch, searchParams, setSearchParams]);

  // Out-of-range page (e.g. after a search): go back to page 1.
  useEffect(() => {
    if (!loading && !error && page > 1 && (data.totalPages === 0 || page > data.totalPages)) {
      const next = new URLSearchParams(normalizedSearch);
      next.delete("page");
      setSearchParams(next, { replace: true });
    }
  }, [normalizedSearch, page, data.totalPages, error, loading, setSearchParams]);

  const handleSearch = (nextQuery) => {
    const next = new URLSearchParams();
    if (nextQuery) next.set("q", nextQuery.slice(0, 100));
    setSearchParams(next);
    if (nextQuery) {
      document.getElementById("marketplace-catalog")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handlePageChange = (nextPage) => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    if (nextPage > 1) next.set("page", String(nextPage));
    setSearchParams(next);
    document.getElementById("marketplace-catalog")?.scrollIntoView({ behavior: "smooth" });
  };

  const countLabel = loading && !data.items.length
    ? "Loading…"
    : `${data.totalItems.toLocaleString("en-US")} ${data.totalItems === 1 ? "tool" : "tools"}`;

  return (
    <div className={styles.page}>
      <HeroSection>
        <SearchBar key={query} initialQuery={query} onSearch={handleSearch} loading={loading} />
      </HeroSection>

      <section
        id="marketplace-catalog"
        className={styles.catalog}
        aria-labelledby="catalog-title"
      >
        <header className={styles.catalogHeader}>
          <div>
            <h2 id="catalog-title" className={styles.catalogTitle}>
              {query ? "Search results" : "Published tools"}
            </h2>
            <p className={styles.catalogMeta} aria-live="polite">
              {countLabel} · newest releases first
            </p>
          </div>
          {query ? (
            <button
              type="button"
              className={styles.queryChip}
              onClick={() => handleSearch("")}
              aria-label={`Clear search for ${query}`}
            >
              “{query}” <FiX aria-hidden="true" />
            </button>
          ) : null}
        </header>

        <ProductGrid
          data={data}
          loading={loading}
          error={error}
          query={query}
          onRetry={productsState.refetch}
          onPageChange={handlePageChange}
          onClearQuery={() => handleSearch("")}
        />
      </section>
    </div>
  );
};

export default Marketplace;
