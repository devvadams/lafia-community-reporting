"use client";

import { MotionConfig, motion } from "framer-motion";
import type { ReactNode } from "react";

export const SNAPPY_TAP = { scale: 0.97 } as const;
export const SNAPPY_SPRING = {
  type: "spring" as const,
  stiffness: 520,
  damping: 32,
  mass: 0.7,
};

/**
 * Global Framer Motion configuration respecting user reduced-motion
 * preferences while giving interactive controls snappy spring physics.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={SNAPPY_SPRING}>
      {children}
    </MotionConfig>
  );
}

/**
 * Custom civic shield + map-pin brand emblem in Civic Emerald.
 */
export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="lafiaShieldGrad"
          x1="4"
          y1="3"
          x2="36"
          y2="37"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <path
        d="M20 3L6 8.6V18.8C6 27.6 12.1 34.4 20 37C27.9 34.4 34 27.6 34 18.8V8.6L20 3Z"
        fill="url(#lafiaShieldGrad)"
      />
      <path
        d="M20 11.2C16.134 11.2 13 14.334 13 18.2C13 23.15 20 29.2 20 29.2C20 29.2 27 23.15 27 18.2C27 14.334 23.866 11.2 20 11.2Z"
        fill="#FFFFFF"
      />
      <circle cx="20" cy="18.2" r="2.9" fill="#047857" />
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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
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
      <div className="page-load-bar h-full w-full bg-[#059669]" />
    </div>
  );
}
