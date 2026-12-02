"use client";

import Icon from "@/app/components/ui-icon";
import styles from "./admin.module.css";

export default function AdminPagination({
  page,
  totalPages,
  total,
  unit = "mục",
  disabled = false,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  unit?: string;
  disabled?: boolean;
  onPageChange: (nextPage: number) => void;
}) {
  if (total === 0) return null;

  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(start + 4, totalPages);
  const pageNumbers = Array.from(
    { length: end - start + 1 },
    (_, index) => start + index,
  );
  if (start > 1) pageNumbers.unshift(1);
  if (end < totalPages) pageNumbers.push(totalPages);

  return (
    <nav className={styles.pagination} aria-label="Phân trang quản trị">
      {totalPages > 1 && (
        <div className={styles.paginationControls}>
          <button
            type="button"
            className={styles.paginationBtn}
            disabled={page <= 1 || disabled}
            onClick={() => onPageChange(page - 1)}
          >
            <Icon name="chevronLeft" />
            <span>Trước</span>
          </button>

          <div className={styles.paginationPages}>
            {pageNumbers.map((pageNumber, index) => (
              <span className={styles.paginationEntry} key={pageNumber}>
                {index > 0 && pageNumber - pageNumbers[index - 1] > 1 && (
                  <span aria-hidden="true">…</span>
                )}
                <button
                  type="button"
                  className={styles.paginationPageBtn}
                  data-active={pageNumber === page}
                  aria-current={pageNumber === page ? "page" : undefined}
                  disabled={disabled || pageNumber === page}
                  onClick={() => onPageChange(pageNumber)}
                >
                  {pageNumber}
                </button>
              </span>
            ))}
          </div>

          <button
            type="button"
            className={styles.paginationBtn}
            disabled={page >= totalPages || disabled}
            onClick={() => onPageChange(page + 1)}
          >
            <span>Sau</span>
            <Icon name="chevronRight" />
          </button>
        </div>
      )}

      <span className={styles.paginationSummary}>
        Trang {page}/{totalPages} · Tổng {total} {unit}
      </span>
    </nav>
  );
}
