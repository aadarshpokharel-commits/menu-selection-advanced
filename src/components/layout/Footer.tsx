import Link from "next/link";
import { siteConfig } from "@/config/site";
import { WokMark } from "@/components/brand/Logo";
import { PromoTicker } from "./PromoTicker";
import type { SiteSettings } from "@/lib/data/types";

const colTitle = "eyebrow mb-4 text-mustard";
const linkCls = "text-paper/80 transition-colors hover:text-mustard";

/** Link structure comes from config; contact details, hours and copy come from site settings. */
export function Footer({ site, year }: { site: SiteSettings; year: number }) {
  const { footer } = siteConfig;
  const contact = { addressLines: site.addressLines, phone: site.phone, phoneHref: site.phoneHref, email: site.email, instagram: site.instagram };
  const hours = site.hours;
  const brand = { name: site.brandName };

  return (
    <footer id="contact" className="relative bg-crimson text-paper">
      <PromoTicker items={site.tickerItems} className="border-b border-paper/10 bg-crimson-deep" />

      <div className="mx-auto max-w-[1440px] px-5 pt-16 pb-8 sm:px-8 lg:px-12 lg:pt-24">
        <div className="flex flex-col-reverse gap-10 border-b border-paper/15 pb-12 md:flex-row md:items-end md:justify-between lg:pb-16">
          <h2 className="display max-w-[14ch] text-[3.4rem] sm:text-7xl lg:text-[7.5rem]">
            {site.footerHeading.split(" ").map((word, i, arr) => (
              <span key={i} className={i >= arr.length - 1 ? "text-mustard" : undefined}>
                {word}
                {i < arr.length - 1 ? " " : ""}
              </span>
            ))}
          </h2>
          <Link href="/" aria-label={`${brand.name}, back to top`} className="self-start rounded-full md:self-auto">
            <span className="grid h-24 w-24 place-items-center rounded-full bg-maroon ring-4 ring-paper/10 sm:h-32 sm:w-32 lg:h-40 lg:w-40">
              <WokMark className="h-14 w-14 text-tan sm:h-20 sm:w-20 lg:h-24 lg:w-24" />
            </span>
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 text-[0.95rem] md:grid-cols-4">
          {footer.columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className={colTitle}>{col.title}</h3>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className={linkCls}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h3 className={colTitle}>Find us</h3>
            <address className="space-y-2.5 not-italic">
              <p className="text-paper/80">
                {contact.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </p>
              <p>
                <a href={contact.phoneHref} className={linkCls}>
                  {contact.phone}
                </a>
              </p>
              <p>
                <a href={`mailto:${contact.email}`} className={`${linkCls} break-all`}>
                  {contact.email}
                </a>
              </p>
              <p>
                <a href={contact.instagram.href} target="_blank" rel="noreferrer" className={linkCls}>
                  Instagram {contact.instagram.handle}
                </a>
              </p>
            </address>
          </div>

          <div>
            <h3 className={colTitle}>Hours</h3>
            <dl className="space-y-3">
              {hours.map((h) => (
                <div key={h.days}>
                  <dt className="font-semibold">{h.days}</dt>
                  <dd className="text-sm text-paper/75">
                    {"lunch" in h && h.lunch && <span className="block">Lunch {h.lunch}</span>}
                    <span className="block">Dinner {h.dinner}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-paper/15 pt-6 text-xs text-paper/65 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {brand.name}. All rights reserved.
          </p>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {footer.legal.map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="hover:text-mustard">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={site.credit.href} className="hover:text-mustard">
                {site.credit.label}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
