import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lafia Civic Report — Community Problem Reporting",
    short_name: "Lafia Report",
    description:
      "Geolocation-based community problem reporting and descriptive hotspot mapping for Lafia Metropolis, Nasarawa State.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#2391FF",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
