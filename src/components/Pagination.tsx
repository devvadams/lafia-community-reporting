"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0 || totalPages <= 1) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  return (
    <nav
      aria-label="Report list pagination"
      className="flex flex-col gap-3 border-t border-[#E2E8F0] bg-[#F6F8FB] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <p
        aria-live="polite"
        className="text-xs text-[#64748B] tabular-nums"
      >
        Showing <span className="font-medium text-black">{start}</span>–
        <span className="font-medium text-black">{end}</span> of{" "}
        <span className="font-medium text-black">{totalItems}</span>{" "}
        {totalItems === 1 ? "report" : "reports"}
      </p>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-medium text-black transition-colors hover:border-[#2391FF] hover:text-[#2391FF] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>

        <span className="text-xs font-medium tabular-nums text-[#475569]">
          Page {currentPage} of {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-medium text-black transition-colors hover:border-[#2391FF] hover:text-[#2391FF] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  );
}
