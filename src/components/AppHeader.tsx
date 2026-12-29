"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, LogOut, Sun, Moon, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "./BrandAndMotion";
import { useAuth } from "./AuthProvider";
import { useTheme } from "./ThemeProvider";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  matchPrefix?: boolean;
}

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.role === "admin" || user?.role === "system_admin";

  const navItems: NavItem[] = isAdmin
    ? [
        { href: "/admin", label: "Dashboard" },
        { href: "/admin/map", label: "Hotspot Map", matchPrefix: true },
        { href: "/report", label: "Submit Report", matchPrefix: true },
      ]
    : user
      ? [
          { href: "/report", label: "Submit Report", matchPrefix: true },
          { href: "/my-reports", label: "My Reports", matchPrefix: true },
        ]
      : [];

  const isActive = (item: NavItem) =>
    item.matchPrefix ? pathname.startsWith(item.href) : pathname === item.href;

  const handleLogout = async () => {
    try {
      await logout();
      setMobileOpen(false);
      toast.success("Signed out safely.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
    }
  };

  const reportHref = user ? "/report" : "/auth?next=/report";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B1120]/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 focus-visible:rounded-lg"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark className="h-9 w-9 shrink-0" />
          <div className="leading-tight">
            <span className="font-display block text-[15px] font-extrabold tracking-tight text-[#0F172A] dark:text-slate-50">
              Lafia Civic Report
            </span>
            <span className="hidden text-[11px] font-medium text-[#64748B] dark:text-slate-400 sm:block">
              Lafia LGA &middot; Nasarawa State
            </span>
          </div>
        </Link>

        {/* Authenticated primary navigation */}
        {navItems.length > 0 && (
          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Primary"
          >
            {navItems.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative px-3.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "text-[#047857] dark:text-emerald-400"
                      : "text-[#475569] hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white"
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="header-active-underline"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-x-3.5 -bottom-[17px] h-[2px] rounded-full bg-[#059669]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right-aligned controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/70 text-[#475569] transition-colors hover:border-slate-300 hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-emerald-500/50 dark:hover:text-emerald-300"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {user ? (
            <>
              <span className="max-w-[160px] truncate px-1 text-xs font-medium text-[#475569] dark:text-slate-400">
                {user.displayName}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            </>
          ) : (
            <>
              {pathname !== "/auth" && (
                <Link
                  href="/auth"
                  className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Sign in
                </Link>
              )}
              <Link
                href={reportHref}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#065F46] dark:bg-[#059669] dark:hover:bg-[#047857]"
              >
                Submit a report
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile theme & menu controls */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white/80 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white/80 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile slide-down navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120] md:hidden"
          >
            <nav aria-label="Mobile" className="space-y-2 px-4 py-4">
              {navItems.map((item) => {
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "block rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-emerald-50 text-[#047857] dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "text-[#475569] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {user ? (
                <div className="flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
                  <span className="truncate pr-3 text-xs font-medium text-[#475569] dark:text-slate-400">
                    {user.displayName}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0F172A] dark:border-slate-700 dark:text-slate-100"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    href={reportHref}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    Submit a report
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  {pathname !== "/auth" && (
                    <Link
                      href="/auth"
                      onClick={() => setMobileOpen(false)}
                      className="block w-full rounded-lg border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-[#0F172A] dark:border-slate-700 dark:text-slate-100"
                    >
                      Sign in
                    </Link>
                  )}
                </div>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
