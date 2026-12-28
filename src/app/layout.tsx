import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { env } from "@/config/env";
import { site } from "@/config/site";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  appleWebApp: { capable: true, title: site.name, statusBarStyle: "default" },
  openGraph: { siteName: site.name, locale: site.locale, type: "website" },
};

// viewport-fit lets the bottom navigation clear the iPhone home indicator.
export const viewport: Viewport = { themeColor: "#f5f0e8", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col"><Providers>{children}</Providers></body>
    </html>
  );
}
