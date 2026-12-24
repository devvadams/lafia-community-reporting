import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { Toaster } from "sonner";
import { getCurrentUser } from "@/lib/server/auth";
import { getDataMode } from "@/lib/server/config";
import { AuthProvider } from "@/components/AuthProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { TopPageLoadBar, MotionProvider } from "@/components/BrandAndMotion";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "http://localhost:3000";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#090D12" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Lafia Civic Report",
  title: {
    default: "Lafia Civic Report — Community Problem Reporting & Hotspot Mapping",
    template: "%s | Lafia Civic Report",
  },
  description:
    "Geolocation-based community problem reporting system with administrative review and descriptive hotspot mapping across the 13 wards of Lafia LGA, Nasarawa State.",
  keywords: [
    "Lafia",
    "Nasarawa State",
    "community reporting",
    "geolocation",
    "hotspot mapping",
    "infrastructure",
    "flooding",
    "public health",
    "security",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: "/",
    siteName: "Lafia Civic Report",
    title: "Lafia Civic Report — Community Problem Reporting & Hotspot Mapping",
    description:
      "Submit infrastructure, flooding, security, and public-health concerns with GPS coordinates across the 13 wards of Lafia LGA.",
  },
  twitter: {
    card: "summary",
    title: "Lafia Civic Report",
    description:
      "Geolocation-based community problem reporting and descriptive hotspot mapping for Lafia Metropolis, Nasarawa State.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Lafia Report",
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('lafia-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = saved === 'dark' || (!saved && prefersDark);
    if (dark) {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }
  } catch (e) {}
})();
`;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Lafia Civic Report",
  applicationCategory: "GovernmentApplication",
  operatingSystem: "Any",
  description:
    "Geolocation-based community problem reporting system with administrative review and descriptive hotspot mapping for Lafia LGA, Nasarawa State, Nigeria.",
  areaServed: {
    "@type": "AdministrativeArea",
    name: "Lafia Local Government Area, Nasarawa State, Nigeria",
  },
  url: siteUrl,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, mode] = await Promise.all([
    getCurrentUser(),
    Promise.resolve(getDataMode()),
  ]);

  return (
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="flex min-h-screen flex-col bg-[var(--surface-canvas)] font-sans text-black antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[#0F6FE0] focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        <ThemeProvider>
          <MotionProvider>
            <TopPageLoadBar />
            <AuthProvider initialUser={user} initialMode={mode}>
              <AppHeader />
              <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
                {children}
              </main>
              <AppFooter />
              <Toaster
                position="top-right"
                toastOptions={{
                  style: {
                    fontFamily: "var(--font-poppins), Poppins, sans-serif",
                    borderRadius: "12px",
                    boxShadow: "0 12px 28px rgba(0, 0, 0, 0.14)",
                  },
                }}
                richColors
                closeButton
              />
            </AuthProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
