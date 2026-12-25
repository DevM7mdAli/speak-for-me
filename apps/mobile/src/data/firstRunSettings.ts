import { deviceLanguage } from '@/i18n';

import { DEFAULT_SETTINGS, type AppSettings } from './models';

/**
 * Settings for an install where nobody has chosen anything yet, or where the
 * stored row cannot be read. The app opens in the phone's language: on an
 * Arabic phone the native layout is already right-to-left, so starting in
 * English would show the wrong language and then ask for a restart to undo
 * the direction.
 */
export function firstRunSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, language: deviceLanguage() };
}
