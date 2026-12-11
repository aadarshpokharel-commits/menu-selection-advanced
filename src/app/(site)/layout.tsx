import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartLayer } from "@/components/cart/CartDrawer";
import { SplashScreen } from "@/components/splash/SplashScreen";
import { getCurrentYear, getSiteData } from "@/lib/data/queries";

/** Public website chrome: splash, navigation, footer and the floating cart. */
export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [data, year] = await Promise.all([getSiteData(), getCurrentYear()]);
  return (
    <>
      <SplashScreen />
      <Navbar />
      <main id="main">{children}</main>
      <Footer site={data.site} year={year} />
      <CartLayer />
    </>
  );
}
