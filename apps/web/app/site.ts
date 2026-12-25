/**
 * Canonical site configuration.
 *
 * `SITE_URL` drives `metadataBase`, the sitemap, robots and every canonical
 * link, so it lives in one place. It is read from the environment because
 * a preview deployment must not advertise the production URL as canonical —
 * doing so tells search engines to index the wrong host.
 */
/**
 * The site is served from a custom subdomain on GitHub Pages, so it lives at
 * the root and there is no base path to carry into canonicals. Override with
 * NEXT_PUBLIC_SITE_URL on a preview host so it does not advertise the
 * production URL as canonical.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://icu.mohammed.win'
).replace(/\/$/, '');

export const SITE_NAME = 'Speak For Me';

export const SOURCE_URL = 'https://github.com/DevM7mdAli/speak-for-me';

/**
 * Fill these in when each listing is live. The page says "coming to" the
 * stores while both are null, and shows a download link for each one set.
 */
export const STORE_LINKS: { ios: string | null; android: string | null } = {
  ios: null,
  android: null,
};
