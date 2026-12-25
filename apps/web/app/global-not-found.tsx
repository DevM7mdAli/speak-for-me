import type { Metadata } from 'next';
import Link from 'next/link';

import { SiteDocument, siteMetadata } from './components/document';

export const metadata: Metadata = { ...siteMetadata('en'), title: 'Page not found', robots: { index: false } };

/** One 404 for the whole site, so it speaks both languages. */
export default function GlobalNotFound() {
  const link = 'inline-block border-b-2 border-current pb-0.5 font-bold text-primary';
  return (
    <SiteDocument language="en">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 sm:px-10 md:grid-cols-2">
        <div className="flex flex-col items-start gap-5">
          <h1 className="text-h2 font-bold">This page does not exist</h1>
          <p className="text-lead text-muted">The link may be out of date.</p>
          <Link href="/" className={link}>
            Go to the home page
          </Link>
        </div>
        <div lang="ar" dir="rtl" className="flex flex-col items-start gap-5">
          <h2 className="text-h2 font-bold">هذه الصفحة غير موجودة</h2>
          <p className="text-lead text-muted">قد يكون الرابط قديماً.</p>
          <Link href="/ar/" className={link}>
            انتقل إلى الصفحة الرئيسية
          </Link>
        </div>
      </div>
    </SiteDocument>
  );
}
