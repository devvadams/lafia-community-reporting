import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export function AccessDeniedView() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FDECEC] text-[#E00000]">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold text-black">
        Administrator access required
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[#475569]">
        This workspace is restricted to authorised administrators. Residents may
        submit and view only their own reports.
      </p>
      <div className="mt-7 flex justify-center gap-3">
        <Link
          href="/my-reports"
          className="rounded-xl bg-[#2391FF] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1A7FE6]"
        >
          Go to my reports
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-[#E2E8F0] px-5 py-2.5 text-sm font-medium text-black hover:bg-[#F6F8FB]"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
