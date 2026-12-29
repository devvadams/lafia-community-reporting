import Link from "next/link";
import { BrandMark } from "./BrandAndMotion";
import { PwaInstallButton } from "./PwaInstallButton";

export function AppFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <BrandMark className="h-8 w-8 shrink-0" />
              <span className="font-display text-sm font-extrabold tracking-tight text-[#0F172A] dark:text-slate-50">
                Lafia Civic Report
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-[#475569] dark:text-slate-400">
              Academic web prototype for geolocation-based community problem
              reporting and descriptive hotspot mapping across Lafia LGA,
              Nasarawa State, Nigeria.
            </p>
            <PwaInstallButton />
          </div>

          <nav
            aria-label="Footer quick links"
            className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-xs sm:grid-cols-3"
          >
            <Link
              href="/#how-it-works"
              className="font-medium text-[#475569] transition-colors hover:text-[#047857] dark:text-slate-400 dark:hover:text-emerald-400"
            >
              How it works
            </Link>
            <Link
              href="/#categories"
              className="font-medium text-[#475569] transition-colors hover:text-[#047857] dark:text-slate-400 dark:hover:text-emerald-400"
            >
              Categories
            </Link>
            <Link
              href="/#system-overview"
              className="font-medium text-[#475569] transition-colors hover:text-[#047857] dark:text-slate-400 dark:hover:text-emerald-400"
            >
              System overview
            </Link>
            <Link
              href="/report"
              className="font-medium text-[#475569] transition-colors hover:text-[#047857] dark:text-slate-400 dark:hover:text-emerald-400"
            >
              Submit a report
            </Link>
            <Link
              href="/my-reports"
              className="font-medium text-[#475569] transition-colors hover:text-[#047857] dark:text-slate-400 dark:hover:text-emerald-400"
            >
              My reports
            </Link>
            <Link
              href="/auth"
              className="font-medium text-[#475569] transition-colors hover:text-[#047857] dark:text-slate-400 dark:hover:text-emerald-400"
            >
              Sign in
            </Link>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-[#64748B] dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Lafia Local Government Area, Nasarawa State, Nigeria &middot;
            Version 1.0 Prototype
          </p>
          <p className="max-w-lg sm:text-right">
            Not an emergency-response or government dispatch service. Density
            heatmaps illustrate relative report concentration only.
          </p>
        </div>
      </div>
    </footer>
  );
}
