import type { ReactNode } from 'react';

import { SiteDocument, siteMetadata, siteViewport } from '../../components/document';

export const metadata = siteMetadata('ar');
export const viewport = siteViewport;

export default function ArabicLayout({ children }: { children: ReactNode }) {
  return <SiteDocument language="ar">{children}</SiteDocument>;
}
