import type { ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { Tajawal } from 'next/font/google';
import Link from 'next/link';
import { landing, type SiteLanguage } from '@speak-for-me/content';

import { BrandMark } from '../brand-mark';
import { SITE_NAME, SITE_URL } from '../site';
import '../globals.css';

/**
 * Tajawal, and only Tajawal: the same family the app loads, in the same
 * three weights it uses.
 */
const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700'],
  variable: '--font-tajawal',
  display: 'swap',
});

export const siteViewport: Viewport = { themeColor: '#f2f6f5', colorScheme: 'light' };

const HOME = { en: '/', ar: '/ar/' } as const;

/** Everything the two languages share, with that language's words. */
export function siteMetadata(language: SiteLanguage): Metadata {
  const copy = landing[language];
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: copy.metaTitle, template: `%s · ${copy.name}` },
    description: copy.metaDescription,
    applicationName: copy.name,
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: 'health',
    openGraph: {
      type: 'website',
      // Title and description are left out so each page shares its own.
      siteName: copy.name,
      locale: language === 'ar' ? 'ar_SA' : 'en_GB',
      alternateLocale: language === 'ar' ? 'en_GB' : 'ar_SA',
    },
    twitter: { card: 'summary_large_image' },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
    formatDetection: { telephone: false },
  };
}

/** For the two home pages, which are translations of each other. */
export function homeMetadata(language: SiteLanguage): Metadata {
  return {
    alternates: {
      canonical: HOME[language],
      languages: { en: HOME.en, ar: HOME.ar, 'x-default': HOME.en },
    },
  };
}

/**
 * Structured data. `SoftwareApplication` is the honest type, not a
 * MedicalWebPage, and the disclaimer travels with it so a rich result cannot
 * imply more than the product does.
 */
const structuredData = (language: SiteLanguage) => ({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: landing[language].name,
  description: landing[language].metaDescription,
  url: SITE_URL + HOME[language],
  applicationCategory: 'HealthApplication',
  operatingSystem: 'iOS, Android',
  isAccessibleForFree: true,
  inLanguage: ['en', 'ar'],
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  disclaimer: landing[language].footer.statement,
});

/** The whole document around a page. Each language has its own root layout,
    so `lang` and `dir` are right from the first byte. */
export function SiteDocument({ language, children }: { language: SiteLanguage; children: ReactNode }) {
  const copy = landing[language];
  const other = language === 'en' ? 'ar' : 'en';
  const home = HOME[language];
  const wide = 'mx-auto max-w-7xl px-5 sm:px-10';

  return (
    <html lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'} className={tajawal.variable}>
      <body className="flex min-h-dvh flex-col">
        <script
          type="application/ld+json"
          // Serialised from a literal we control, not user input.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(language)) }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-primary focus:px-5 focus:py-3 focus:text-on-primary"
        >
          {copy.skip}
        </a>

        <header>
          <div className={`${wide} flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4`}>
            <Link href={home} className="flex min-h-11 items-center gap-3 text-lead font-bold">
              <BrandMark className="h-10 w-10" decorative />
              {copy.name}
            </Link>
            <nav aria-label={copy.nav.label}>
              <ul className="-mx-3 flex items-center text-small font-medium">
                {(['how', 'phrases', 'limits'] as const).map((id) => (
                  <li key={id} className={id === 'limits' ? '' : 'max-sm:hidden'}>
                    <Link href={`${home}#${id}`} className="flex min-h-11 items-center px-3 hover:text-primary">
                      {copy.nav[id]}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href={HOME[other]}
                    lang={other}
                    hrefLang={other}
                    className="flex min-h-11 items-center px-3 font-bold text-primary"
                  >
                    {copy.nav.otherLanguage}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </header>

        <main id="main" className="grow">{children}</main>

        <footer className="night border-t border-hairline">
          <div className={`${wide} grid gap-x-20 gap-y-8 py-14 lg:grid-cols-2`}>
            <p className="max-w-[56ch] text-small text-muted">{copy.footer.statement}</p>
            <nav aria-label={copy.footer.legalLabel}>
              {language === 'ar' && <p className="text-small text-muted">{copy.footer.legalLabel}</p>}
              <ul className="-mx-3 flex flex-wrap text-small">
                {(
                  [
                    ['medical-disclaimer', 'disclaimer'],
                    ['privacy', 'privacy'],
                    ['terms', 'terms'],
                    ['accessibility', 'accessibility'],
                  ] as const
                ).map(([slug, key]) => (
                  <li key={slug}>
                    <Link
                      href={`/legal/${slug}`}
                      className="flex min-h-11 items-center px-3 underline-offset-4 hover:underline"
                    >
                      {copy.footer[key]}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </footer>

        {/* Cloudflare Web Analytics: cookieless, no cross-site tracking. */}
        <script
          type="module"
          defer
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "335bcdf20a9044578fc99aead8cf2851"}'
        />
      </body>
    </html>
  );
}
