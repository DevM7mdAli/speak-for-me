import { Children, type ReactNode } from 'react';

import { containsArabicScript } from '@/i18n/speechLanguage';

/**
 * Tajawal declares an ascent of 0.643em and a descent of 0.357em, but its
 * Arabic marks reach about 1.02em above the baseline and 0.62em below it
 * (bold «جيداً» and «جارٍ»). Both platforms centre the declared box inside the
 * line height and cut off whatever falls outside, so at 1.35 a hamza lost
 * its top and a tanween disappeared. 1.8 leaves 1.043em above the baseline
 * and 0.757em below it, enough for every Arabic string the app ships.
 */
const ARABIC_LEADING = 'leading-[1.8]';
const LATIN_LEADING = 'leading-[1.35]';

function plainText(children: ReactNode): string {
  return Children.toArray(children)
    .filter((child) => typeof child === 'string' || typeof child === 'number')
    .join('');
}

/** Chosen from the text itself: either script can appear in either language. */
export function leadingClass(children: ReactNode): string {
  return containsArabicScript(plainText(children)) ? ARABIC_LEADING : LATIN_LEADING;
}

/**
 * The leading edge, unless the caller asked for something else.
 *
 * React Native swaps left and right in a right-to-left layout, so
 * `text-left` is the start of the line in both languages. Leaving alignment
 * unset is not the same thing: iOS then follows the phone's language, which
 * put Arabic titles on the left.
 */
export function alignmentClass(className?: string): string {
  return /(^|\s)text-(center|right|left)(\s|$)/.test(className ?? '') ? '' : 'text-left';
}
