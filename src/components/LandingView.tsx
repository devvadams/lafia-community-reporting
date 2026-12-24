"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { CATEGORY_META, CATEGORY_OPTIONS } from "@/lib/types";
import { useAuth } from "./AuthProvider";

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.06,
      duration: 0.38,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  }),
};

export function LandingView() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "system_admin";

  const primaryHref = user ? (isAdmin ? "/admin" : "/report") : "/auth?next=/report";
  const primaryLabel = user
    ? isAdmin
      ? "Open admin dashboard"
      : "Submit a report"
    : "Submit a report";

  const steps = [
    {
      step: "Step 1",
      title: "Capture location and ward",
      body: "Enable device location to record coordinates within Lafia LGA, and confirm your ward from the 13 wards list.",
    },
    {
      step: "Step 2",
      title: "Submit report details",
      body: "Select a category, describe what was observed, and optionally take a photo with your phone or upload one.",
    },
    {
      step: "Step 3",
      title: "Administrative review and mapping",
      body: "Authorised administrators review each submission, check for possible duplicates, update status, and view accepted report concentrations.",
    },
  ];

  const overviewItems = [
    {
      label: "Coverage area",
      value: "Lafia Local Government Area (13 Wards)",
    },
    {
      label: "Problem categories",
      value: "Infrastructure, Flooding, Security, Public Health",
    },
    {
      label: "Record tracking",
      value: "Review decision stored separately from operational status",
    },
    {
      label: "Spatial output",
      value: "Interactive map with descriptive report-density heatmap",
    },
  ];

  return (
    <div className="bg-[var(--surface-canvas)]">
      {/* Hero section with calm, respectful typography and generous breathing room */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:px-8 sm:py-24 lg:px-10 lg:py-28">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <motion.p
              custom={0}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="text-sm font-medium tracking-wide text-[#2391FF]"
            >
              Lafia Metropolis, Nasarawa State
            </motion.p>

            <motion.h1
              custom={1}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="mt-5 text-3xl font-semibold leading-[1.2] tracking-tight text-black sm:text-5xl"
            >
              Community Problem Reporting System
            </motion.h1>

            <motion.p
              custom={2}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="mt-6 max-w-xl text-base font-normal leading-relaxed text-[#475569] sm:text-lg"
            >
              A structured web portal for residents of Lafia LGA to report
              infrastructure, flooding, security, and public-health concerns
              with geographic coordinates and optional photographic evidence.
            </motion.p>

            <motion.div
              custom={3}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="mt-10 flex flex-wrap items-center gap-4"
            >
              <Link
                href={primaryHref}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2391FF] px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#1A7FE6]"
              >
                {primaryLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>

              {!user && (
                <Link
                  href="/auth?tab=register"
                  className="rounded-xl border border-[#E2E8F0] px-6 py-3.5 text-sm font-medium text-black transition-colors hover:border-black hover:bg-[#F6F8FB]"
                >
                  Create resident account
                </Link>
              )}

              {user && !isAdmin && (
                <Link
                  href="/my-reports"
                  className="rounded-xl border border-[#E2E8F0] px-6 py-3.5 text-sm font-medium text-black transition-colors hover:border-black hover:bg-[#F6F8FB]"
                >
                  View my reports
                </Link>
              )}
            </motion.div>

            <motion.p
              custom={4}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="mt-8 max-w-lg text-xs leading-relaxed text-[#64748B]"
            >
              This prototype organises community reports for administrative
              review and spatial mapping. It is not an emergency-response
              service.
            </motion.p>
          </div>

          {/* Restrained institutional summary card */}
          <motion.aside
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB] p-7 sm:p-9 lg:col-span-5"
          >
            <h2 className="text-base font-semibold text-black">
              System Overview
            </h2>
            <dl className="mt-6 divide-y divide-[#E2E8F0]">
              {overviewItems.map((item) => (
                <div key={item.label} className="py-4 first:pt-0 last:pb-0">
                  <dt className="text-xs font-medium text-[#64748B]">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-sm font-medium leading-relaxed text-black">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </motion.aside>
        </div>
      </section>

      {/* How reporting works */}
      <section className="border-y border-[#E2E8F0] bg-[#F6F8FB]">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:px-8 sm:py-24 lg:px-10">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl">
              How reporting works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-base">
              Three clear steps connect a resident submission to administrative
              review and geographic visualisation.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
            {steps.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.36,
                  delay: idx * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-7 sm:p-8"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2391FF]">
                  {item.step}
                </p>
                <h3 className="mt-4 text-lg font-semibold text-black">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                  {item.body}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported categories */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:px-8 sm:py-24 lg:px-10">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl">
            Problem categories
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-base">
            Submissions are organised under four standard categories to support
            accurate review, filtering, and mapping.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_OPTIONS.map((key, idx) => {
            const cat = CATEGORY_META[key];
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.32,
                  delay: idx * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="rounded-2xl border border-[#E2E8F0] border-t-2 bg-white p-6 sm:p-7"
                style={{ borderTopColor: cat.color }}
              >
                <h3 className="text-base font-semibold text-black">
                  {cat.label}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
                  {cat.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
