import type { ReactNode } from 'react';

import { SiteDocument, siteMetadata, siteViewport } from '../components/document';

export const metadata = siteMetadata('en');
export const viewport = siteViewport;

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return <SiteDocument language="en">{children}</SiteDocument>;
}
