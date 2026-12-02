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
  if (totalPages <= 1 && total === 0) return null;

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
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                className={styles.paginationPageBtn}
                data-active={pageNumber === page}
                aria-current={pageNumber === page ? "page" : undefined}
                disabled={disabled}
                onClick={() => onPageChange(pageNumber)}
              >
                {pageNumber}
              </button>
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
