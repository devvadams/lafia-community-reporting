"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, LogOut, Sun, Moon } from "lucide-react";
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

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 focus-visible:rounded-md"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark className="h-8 w-8" />
          <div className="leading-tight">
            <span className="block text-[15px] font-semibold tracking-tight text-black">
              Lafia Civic Report
            </span>
            <span className="hidden text-[11px] font-normal text-[#64748B] sm:block">
              Community Reporting &amp; Mapping
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {navItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "text-[#2391FF]"
                    : "text-[#475569] hover:text-black"
                )}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="header-active-underline"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-x-3.5 -bottom-[17px] h-[2px] rounded-full bg-[#2391FF]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Desktop right controls */}
        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition-colors hover:border-[#2391FF] hover:text-[#2391FF]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {user ? (
            <>
              <span className="max-w-[160px] truncate text-xs font-medium text-[#64748B]">
                {user.displayName}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-[#000000] transition-colors hover:border-[#000000] hover:bg-[#F6F8FB]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </>
          ) : (
            pathname !== "/auth" && (
              <Link
                href="/auth"
                className="rounded-lg bg-[#2391FF] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1A7FE6]"
              >
                Sign in
              </Link>
            )
          )}
        </div>

        {/* Mobile theme & menu buttons */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] text-black"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] text-black"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[#E2E8F0] bg-white md:hidden"
          >
            <div className="space-y-1 px-4 py-4">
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
                        ? "bg-[#EBF5FF] text-[#2391FF]"
                        : "text-[#334155] hover:bg-[#F6F8FB]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="pt-2">
                {user ? (
                  <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3">
                    <span className="truncate pr-3 text-xs font-medium text-[#64748B]">
                      {user.displayName}
                    </span>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-black"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                ) : (
                  pathname !== "/auth" && (
                    <Link
                      href="/auth"
                      onClick={() => setMobileOpen(false)}
                      className="block w-full rounded-lg bg-[#2391FF] px-4 py-2.5 text-center text-sm font-medium text-white"
                    >
                      Sign in
                    </Link>
                  )
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
