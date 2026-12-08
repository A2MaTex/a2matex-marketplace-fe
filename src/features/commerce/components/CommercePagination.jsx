import { Pagination } from "@/common/components/ui";

export default function CommercePagination({ page, totalPages, loading, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <Pagination
      page={page}
      pageCount={totalPages}
      onChange={(next) => !loading && onPageChange(next)}
    />
  );
}
