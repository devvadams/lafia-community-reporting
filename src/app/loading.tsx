export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-56 rounded-lg bg-[#EEF2F7]" />
        <div className="h-4 w-80 max-w-full rounded-md bg-[#F6F8FB]" />
        <div className="grid grid-cols-1 gap-6 pt-4 md:grid-cols-3">
          <div className="h-36 rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB]" />
          <div className="h-36 rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB]" />
          <div className="h-36 rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB]" />
        </div>
      </div>
    </div>
  );
}
