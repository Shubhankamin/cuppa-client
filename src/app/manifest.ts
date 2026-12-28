import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/** Makes the site installable. Colours match globals.css. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: site.name,
    short_name: site.name,
    description: site.description,
    lang: "en-IN",
    // The app opens on the dashboard; without a login that leads to the login page.
    start_url: "/home",
    scope: "/",
    display: "standalone",
    background_color: "#f5f0e8",
    theme_color: "#f5f0e8",
    categories: ["food", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Shown on a long press of the icon.
    shortcuts: [
      { name: "Redeem a drink", url: "/redeem" },
      { name: "Find a café", url: "/cafes" },
    ],
  };
}
