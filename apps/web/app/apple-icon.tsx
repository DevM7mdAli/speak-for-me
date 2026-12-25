import { ImageResponse } from 'next/og';

import { BrandMark } from './brand-mark';

// Prerendered at build time: `output: 'export'` cannot serve a
// dynamic route handler.
export const dynamic = 'force-static';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** The app icon, full square: iOS rounds the corners itself. */
export default function AppleIcon() {
  return new ImageResponse(<BrandMark size={size.width} rounded={false} />, { ...size });
}
