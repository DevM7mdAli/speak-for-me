import { ImageResponse } from 'next/og';

import { BrandMark } from './brand-mark';

// Prerendered at build time: `output: 'export'` cannot serve a
// dynamic route handler.
export const dynamic = 'force-static';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

/** The favicon: the app icon itself, which stays legible at 32px. */
export default function Icon() {
  return new ImageResponse(<BrandMark size={size.width} />, { ...size });
}
