"use client";

import Link from "next/link";
import {
  ArrowRight,
  AlertTriangle,
  Construction,
  FileText,
  Flame,
  GitCompareArrows,
  HeartPulse,
  LayoutGrid,
  Map,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Waves,
} from "lucide-react";
import { useAuth } from "./AuthProvider";

const SYSTEM_OVERVIEW = [
  {
    label: "Coverage Area",
    value: "13 Wards",
    detail: "Lafia LGA, Nasarawa State",
    icon: Map,
  },
  {
    label: "Problem Categories",
    value: "4 Standard",
    detail: "Structured classification",
    icon: LayoutGrid,
  },
  {
    label: "Record Tracking",
    value: "Separated",
    detail: "Review & operational status",
    icon: GitCompareArrows,
  },
  {
    label: "Spatial Output",
    value: "Density Heatmap",
    detail: "Descriptive accepted reports",
    icon: Flame,
  },
];

const STEPS = [
  {
    number: "01",
    title: "Capture location & ward",
    description:
      "Enable device GPS or place a pin on the Lafia map, then confirm your ward from the 13 wards of Lafia LGA.",
    icon: MapPin,
  },
  {
    number: "02",
    title: "Describe & document",
    description:
      "Choose a required category, enter clear details, and attach optional evidence via live camera or file upload.",
    icon: FileText,
  },
  {
    number: "03",
    title: "Review & density mapping",
    description:
      "Authorised administrators assess submissions, inspect advisory duplicate flags, update status, and map accepted points.",
    icon: ShieldCheck,
  },
];

const CATEGORIES = [
  {
    id: "infrastructure",
    title: "Infrastructure",
    description:
      "Roads, drainage channels, bridges, culverts, streetlights, and public utilities.",
    icon: Construction,
    iconBg: "bg-blue-50 text-[#1D4ED8] border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30",
    hoverBorder: "hover:border-blue-300 dark:hover:border-blue-500/50",
    tagText: "text-[#1D4ED8] dark:text-blue-300",
    tagLabel: "Roads & Utilities",
  },
  {
    id: "flooding",
    title: "Flooding",
    description:
      "Standing floodwater, blocked waterways, erosion, and stormwater overflow.",
    icon: Waves,
    iconBg: "bg-cyan-50 text-[#0E7490] border-cyan-200/80 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30",
    hoverBorder: "hover:border-cyan-300 dark:hover:border-cyan-500/50",
    tagText: "text-[#0E7490] dark:text-cyan-300",
    tagLabel: "Drainage & Runoff",
  },
  {
    id: "security",
    title: "Security",
    description:
      "Non-emergency neighbourhood safety concerns, unlit corridors, and vandalism.",
    icon: ShieldAlert,
    iconBg: "bg-amber-50 text-[#B45309] border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
    hoverBorder: "hover:border-amber-300 dark:hover:border-amber-500/50",
    tagText: "text-[#B45309] dark:text-amber-300",
    tagLabel: "Non-Emergency Safety",
  },
  {
    id: "public_health",
    title: "Public Health",
    description:
      "Open waste dumping, stagnant water, sanitation gaps, and blocked refuse sites.",
    icon: HeartPulse,
    iconBg: "bg-rose-50 text-[#BE123C] border-rose-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    hoverBorder: "hover:border-rose-300 dark:hover:border-emerald-500/50",
    tagText: "text-[#BE123C] dark:text-emerald-300",
    tagLabel: "Sanitation & Waste",
  },
];

const SAMPLE_WARD_TAGS = ["Chiroma", "Makama", "Gayam", "Shabu / Kwandere"];

export function LandingView() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "system_admin";

  const primaryHref = user
    ? isAdmin
      ? "/admin"
      : "/report"
    : "/auth?next=/report";
  const primaryLabel = user
    ? isAdmin
      ? "Open admin dashboard"
      : "Submit a report"
    : "Submit a report";

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#0B1120]">
      {/* 1. Two-Column Hero Section */}
      <section
        aria-labelledby="hero-heading"
        className="mx-auto max-w-6xl px-5 pb-20 pt-14 sm:px-8 sm:pb-28 sm:pt-20 lg:px-10 lg:pt-24"
      >
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Left Column */}
          <div className="lg:col-span-7">
            <p className="inline-flex items-center rounded-full border border-emerald-200/90 bg-[#ECFDF5] px-4 py-1.5 text-xs font-semibold tracking-wide text-[#047857] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              Lafia Metropolis, Nasarawa State
            </p>

            <h1
              id="hero-heading"
              className="font-display mt-6 text-3xl font-extrabold leading-[1.14] tracking-tight text-[#0F172A] dark:text-slate-50 sm:text-5xl lg:text-[3.25rem]"
            >
              Report local issues, mapped across Lafia.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#475569] dark:text-slate-300 sm:text-lg">
              A structured civic portal for residents of Lafia LGA to document
              infrastructure, flooding, security, and public-health concerns
              with geolocation coordinates, ward assignment, and administrative
              tracking.
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href={primaryHref}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#047857] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#065F46] hover:shadow-md dark:bg-[#059669] dark:hover:bg-[#047857]"
              >
                {primaryLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              {!user && (
                <Link
                  href="/auth?tab=register"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] shadow-sm transition-all hover:border-slate-400 hover:bg-slate-50 hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800"
                >
                  Create resident account
                </Link>
              )}

              {user && !isAdmin && (
                <Link
                  href="/my-reports"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] shadow-sm transition-all hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  View my reports
                </Link>
              )}
            </div>

            {/* Soft Amber Academic / Non-Emergency Scope Callout */}
            <aside
              role="note"
              aria-label="Academic prototype and non-emergency notice"
              className="mt-10 flex max-w-xl items-start gap-3.5 rounded-2xl border border-amber-200 bg-[#FFFBEB] px-5 py-4 text-xs leading-relaxed text-[#B45309] dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-300"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <p>
                <strong className="font-semibold">
                  Academic Prototype Notice:
                </strong>{" "}
                This portal organises community reports for review and
                descriptive mapping only. It is not an emergency-response or
                government dispatch service.
              </p>
            </aside>
          </div>

          {/* Right Column: Stylized Mock Lafia LGA Ward Hotspot Map UI Preview Card */}
          <figure className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-[#111827] sm:p-7">
              {/* Preview Card Header */}
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                    Spatial Map Preview
                  </p>
                  <p className="font-display mt-0.5 text-base font-bold text-[#0F172A] dark:text-slate-50">
                    Lafia LGA Ward Hotspot Map
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#047857] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <span
                    className="h-2 w-2 rounded-full bg-[#059669]"
                    aria-hidden="true"
                  />
                  13 Wards Covered
                </span>
              </div>

              {/* Stylized Mock Hotspot Map Surface */}
              <div className="map-dot-grid relative mt-4 h-[236px] overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900/80">
                <svg
                  viewBox="0 0 380 236"
                  className="h-full w-full"
                  role="img"
                  aria-label="Illustrative diagram of Lafia LGA study extent with descriptive category markers and relative concentration zones"
                >
                  {/* Stylized Lafia arterial road lines */}
                  <g
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-700"
                    strokeWidth="2"
                    fill="none"
                  >
                    <path d="M0 158 C88 142, 165 112, 232 98 C288 86, 336 62, 380 48" />
                    <path d="M168 0 C176 74, 188 134, 210 236" />
                    <path d="M72 0 C112 66, 148 118, 290 236" />
                  </g>

                  {/* Approximate Lafia LGA boundary frame */}
                  <rect
                    x="24"
                    y="20"
                    width="332"
                    height="196"
                    rx="14"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="1.5"
                    strokeDasharray="6 5"
                    opacity="0.65"
                  />

                  {/* Illustrative concentric density zones */}
                  <circle
                    cx="236"
                    cy="126"
                    r="52"
                    fill="#059669"
                    opacity="0.10"
                  />
                  <circle
                    cx="236"
                    cy="126"
                    r="30"
                    fill="#059669"
                    opacity="0.16"
                  />
                  <circle
                    cx="144"
                    cy="88"
                    r="38"
                    fill="#06B6D4"
                    opacity="0.12"
                  />
                  <circle
                    cx="144"
                    cy="88"
                    r="21"
                    fill="#06B6D4"
                    opacity="0.18"
                  />
                  <circle
                    cx="284"
                    cy="76"
                    r="28"
                    fill="#F59E0B"
                    opacity="0.14"
                  />

                  {/* Category point markers */}
                  <g stroke="#FFFFFF" strokeWidth="2">
                    {/* Infrastructure (Blue) */}
                    <circle cx="222" cy="116" r="6" fill="#2563EB" />
                    <circle cx="246" cy="134" r="5.5" fill="#2563EB" />
                    <circle cx="198" cy="148" r="5" fill="#2563EB" />
                    {/* Flooding (Cyan) */}
                    <circle cx="138" cy="84" r="6" fill="#0891B2" />
                    <circle cx="158" cy="96" r="5.5" fill="#0891B2" />
                    <circle cx="126" cy="102" r="4.5" fill="#0891B2" />
                    {/* Security (Amber) */}
                    <circle cx="284" cy="76" r="5.5" fill="#D97706" />
                    <circle cx="298" cy="90" r="4.5" fill="#D97706" />
                    {/* Public Health (Emerald/Rose) */}
                    <circle cx="244" cy="118" r="5" fill="#E11D48" />
                    <circle cx="104" cy="156" r="5.5" fill="#059669" />
                    <circle cx="120" cy="168" r="4.5" fill="#059669" />
                  </g>

                  {/* Generously padded coordinate badge */}
                  <g>
                    <rect
                      x="34"
                      y="30"
                      width="148"
                      height="30"
                      rx="15"
                      fill="#0F172A"
                      opacity="0.9"
                    />
                    <text
                      x="108"
                      y="49"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="10.5"
                      fontWeight="600"
                      letterSpacing="0.02em"
                    >
                      8.4966° N, 8.5167° E
                    </text>
                  </g>
                </svg>

                {/* Bottom legend overlay */}
                <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/90 bg-white/90 px-3 py-2 text-[11px] backdrop-blur-sm dark:border-slate-700 dark:bg-[#0F172A]/90">
                  <div className="flex items-center gap-1.5 font-medium text-[#0F172A] dark:text-slate-100">
                    <span
                      className="h-2 w-2 rounded-full bg-[#2563EB]"
                      aria-hidden="true"
                    />
                    <span>Infra</span>
                    <span
                      className="ml-1.5 h-2 w-2 rounded-full bg-[#0891B2]"
                      aria-hidden="true"
                    />
                    <span>Flood</span>
                    <span
                      className="ml-1.5 h-2 w-2 rounded-full bg-[#D97706]"
                      aria-hidden="true"
                    />
                    <span>Security</span>
                    <span
                      className="ml-1.5 h-2 w-2 rounded-full bg-[#E11D48]"
                      aria-hidden="true"
                    />
                    <span>Health</span>
                  </div>
                  <span className="font-medium text-[#475569] dark:text-slate-400">
                    Preview
                  </span>
                </div>
              </div>

              {/* Ward Coverage Chips */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {SAMPLE_WARD_TAGS.map((ward) => (
                  <span
                    key={ward}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                  >
                    {ward}
                  </span>
                ))}
                <span className="px-1 text-[11px] font-semibold text-[#047857] dark:text-emerald-400">
                  +9 more wards
                </span>
              </div>
            </div>
          </figure>
        </div>
      </section>

      {/* 2. 4-Column System Overview Strip */}
      <section
        id="system-overview"
        aria-labelledby="overview-heading"
        className="border-y border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]/60"
      >
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:px-10">
          <h2 id="overview-heading" className="sr-only">
            System Overview
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {SYSTEM_OVERVIEW.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.label}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                      {item.label}
                    </span>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-[#ECFDF5] text-[#047857] dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="font-display mt-4 text-xl font-extrabold tracking-tight text-[#0F172A] dark:text-slate-50">
                    {item.value}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                    {item.detail}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. 3-Step Reporting Timeline */}
      <section
        id="how-it-works"
        aria-labelledby="timeline-heading"
        className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28 lg:px-10"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#047857] dark:text-emerald-400">
            Workflow
          </p>
          <h2
            id="timeline-heading"
            className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-slate-50 sm:text-3xl"
          >
            Three clear steps from submission to map
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300 sm:text-base">
            Every report moves through a structured, traceable pipeline designed
            for clarity and responsible administrative review.
          </p>
        </div>

        <div className="relative mt-12">
          {/* Subtle desktop connector line */}
          <div
            aria-hidden="true"
            className="absolute inset-x-16 top-10 hidden h-px bg-slate-200 dark:bg-slate-800 md:block"
          />
          <ol className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.number}
                  className="relative flex flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#047857] font-display text-sm font-extrabold text-white shadow-sm dark:bg-[#059669]">
                      {step.number}
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="font-display mt-6 text-lg font-bold tracking-tight text-[#0F172A] dark:text-slate-50">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                    {step.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 4. Problem Category Cards */}
      <section
        id="categories"
        aria-labelledby="categories-heading"
        className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]/40"
      >
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28 lg:px-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#047857] dark:text-emerald-400">
                Supported Categories
              </p>
              <h2
                id="categories-heading"
                className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-slate-50 sm:text-3xl"
              >
                Four standard reporting categories
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300 sm:text-base">
                Standardised classification keeps filtering, review queues, and
                hotspot density mapping accurate across Lafia LGA.
              </p>
            </div>

            <Link
              href={primaryHref}
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#047857] transition-colors hover:text-[#065F46] dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              Start a report
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.id}
                  href={primaryHref}
                  className={`group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-[#111827] ${cat.hoverBorder}`}
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border ${cat.iconBg}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>

                  <p
                    className={`mt-5 text-[11px] font-semibold uppercase tracking-wider ${cat.tagText}`}
                  >
                    {cat.tagLabel}
                  </p>

                  <h3 className="font-display mt-1.5 text-lg font-bold tracking-tight text-[#0F172A] dark:text-slate-50">
                    {cat.title}
                  </h3>

                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                    {cat.description}
                  </p>

                  <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] transition-colors group-hover:text-[#047857] dark:text-slate-200 dark:group-hover:text-emerald-400">
                    Report issue
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
