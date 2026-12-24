"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#2391FF" />
      <circle cx="18" cy="16" r="7" stroke="#FFFFFF" strokeWidth="2.4" />
      <circle cx="18" cy="16" r="2.6" fill="#30AFFF" stroke="#FFFFFF" strokeWidth="1.2" />
      <path
        d="M12.5 22.5L18 28.5L23.5 22.5"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PageMotion({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function TopPageLoadBar() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] bg-transparent"
    >
      <div className="page-load-bar h-full w-full bg-[#30AFFF]" />
    </div>
  );
}
