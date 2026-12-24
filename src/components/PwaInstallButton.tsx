"use client";

import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";
import { toast } from "sonner";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Registers the installability service worker and renders a clean "Install app"
 * button on supported mobile/desktop browsers (Android Chrome, Edge, etc.),
 * plus a concise Add-to-Home-Screen hint on iOS Safari.
 */
export function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(ua) && !/crios|fxios/.test(ua));

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-blocking: app continues normally if SW registration fails.
      });
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      toast.success("Lafia Civic Report installed on your device.");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (isInstalled) return null;

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={async () => {
          await deferredPrompt.prompt();
          const { outcome } = await deferredPrompt.userChoice;
          if (outcome === "accepted") {
            setDeferredPrompt(null);
          }
        }}
        className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#2391FF]/40 bg-[#EBF5FF] px-4 py-2 text-xs font-medium text-[#2391FF] transition-colors hover:bg-[#2391FF] hover:text-white"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install app
      </button>
    );
  }

  if (isIos) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-[11px] font-medium text-[#475569]">
        <Share className="h-3 w-3 text-[#2391FF]" aria-hidden="true" />
        Tap Share → Add to Home Screen
      </span>
    );
  }

  return null;
}
