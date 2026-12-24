import {
  CATEGORY_META,
  REVIEW_DECISION_META,
  REPORT_STATUS_META,
  type ReportCategory,
  type ReviewDecision,
  type ReportStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const CATEGORY_CLASSES: Record<ReportCategory, string> = {
  infrastructure:
    "bg-[#EBF5FF] text-[#2391FF] dark:bg-[#2391FF]/20 dark:text-[#66B5FF]",
  flooding:
    "bg-[#E6F7FF] text-[#0077CC] dark:bg-[#30AFFF]/20 dark:text-[#5DC4FF]",
  security:
    "bg-[#FDECEC] text-[#E00000] dark:bg-[#E00000]/20 dark:text-[#FF6B6B]",
  public_health:
    "bg-[#F1F5F9] text-[#000000] dark:bg-white/15 dark:text-white",
};

const REVIEW_CLASSES: Record<ReviewDecision, string> = {
  pending_review:
    "bg-[#F6F8FB] text-[#334155] border-[#CBD5E1] dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:border-[#334155]",
  valid:
    "bg-[#EBF5FF] text-[#2391FF] border-[#93C5FD] dark:bg-[#2391FF]/20 dark:text-[#66B5FF] dark:border-[#2391FF]/50",
  duplicate:
    "bg-[#F1F5F9] text-[#000000] border-[#94A3B8] dark:bg-white/10 dark:text-white dark:border-white/30",
  rejected:
    "bg-[#FDECEC] text-[#E00000] border-[#FCA5A5] dark:bg-[#E00000]/20 dark:text-[#FF6B6B] dark:border-[#E00000]/45",
};

const STATUS_CLASSES: Record<ReportStatus, string> = {
  submitted:
    "bg-[#F6F8FB] text-[#475569] dark:bg-[#1E293B] dark:text-[#CBD5E1]",
  acknowledged:
    "bg-[#E6F7FF] text-[#0077CC] dark:bg-[#30AFFF]/20 dark:text-[#5DC4FF]",
  in_progress:
    "bg-[#EBF5FF] text-[#2391FF] dark:bg-[#2391FF]/20 dark:text-[#66B5FF]",
  resolved:
    "bg-[#000000] text-[#FFFFFF] dark:bg-[#FFFFFF] dark:text-[#000000]",
};

export function CategoryBadge({
  category,
  className,
}: {
  category: ReportCategory;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium tracking-tight whitespace-nowrap",
        CATEGORY_CLASSES[category],
        className
      )}
    >
      {CATEGORY_META[category].label}
    </span>
  );
}

export function ReviewDecisionBadge({
  decision,
  className,
}: {
  decision: ReviewDecision;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        REVIEW_CLASSES[decision],
        className
      )}
    >
      {REVIEW_DECISION_META[decision].label}
    </span>
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: ReportStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        STATUS_CLASSES[status],
        className
      )}
    >
      {REPORT_STATUS_META[status].label}
    </span>
  );
}
