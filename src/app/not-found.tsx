import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#2391FF]">
        404
      </p>
      <h1 className="mt-2 text-2xl font-semibold text-black">Page not found</h1>
      <p className="mt-2 text-sm text-[#475569]">
        The page you requested does not exist or may have moved.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-xl bg-[#2391FF] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1A7FE6]"
      >
        Return home
      </Link>
    </div>
  );
}
