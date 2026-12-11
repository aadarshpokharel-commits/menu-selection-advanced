import type { Metadata, Viewport } from "next";
import { Anton, Caveat, DM_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import { themeColors, themeToCss } from "@/config/theme";
import { getSiteData } from "@/lib/data/queries";
import { SiteDataProvider } from "@/components/providers/SiteData";
import { MotionProvider } from "@/components/ui/MotionProvider";
import { splashBootScript } from "@/components/splash/SplashScreen";

const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap", weight: ["500", "700"] });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
  style: ["normal", "italic"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getSiteData();
  return {
    title: { default: `${site.brandName} · ${site.tagline}`, template: `%s · ${site.brandName}` },
    description: site.description,
  };
}

export const viewport: Viewport = {
  themeColor: themeColors.maroon,
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const data = await getSiteData();
  return (
    <html lang="en" className={`${anton.variable} ${dmSans.variable} ${playfair.variable} ${caveat.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: splashBootScript }} />
        <style dangerouslySetInnerHTML={{ __html: themeToCss(data.site.themeColors) }} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-[200] rounded-full bg-mustard px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <SiteDataProvider value={data}>
          <MotionProvider>{children}</MotionProvider>
        </SiteDataProvider>
      </body>
    </html>
  );
}
