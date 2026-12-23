import type { Metadata } from "next";
import { Google_Sans } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/config/site";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Toaster } from "@/components/ui/sonner";

const sans = Google_Sans({
  variable: "--font-sans",
  subsets: ["georgian", "latin"],
  display: "swap",
  // Next has no metrics for Google Sans; the matched fallback face is in globals.css.
  adjustFontFallback: false,
  fallback: ["Google Sans Fallback", "Segoe UI", "Noto Sans Georgian", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ka" className={`${sans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <Toaster />
      </body>
    </html>
  );
}
