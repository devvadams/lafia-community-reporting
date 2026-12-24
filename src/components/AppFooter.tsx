import { PwaInstallButton } from "./PwaInstallButton";

export function AppFooter() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-[#F6F8FB]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-2.5">
          <div>
            <p className="text-sm font-medium text-black">
              Lafia Community Problem Reporting System
            </p>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Academic web prototype scoped to Lafia LGA, Nasarawa State, Nigeria.
            </p>
          </div>
          <PwaInstallButton />
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[#64748B] sm:text-right">
          Not an emergency-response or government dispatch service. Heatmap
          displays relative report concentration only, not verified prevalence or
          predicted risk.
        </p>
      </div>
    </footer>
  );
}
