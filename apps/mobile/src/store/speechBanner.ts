import type { AppSettings } from '@/data/models';
import type { AppLanguage } from '@/i18n';
import { resolveSpeechLanguages } from '@/i18n/speechLanguage';
import type { SoundStatus } from './soundOutputStore';
import type { LanguageSpeechCapability } from './speechStore';

export type SpeechBanner =
  | { kind: 'sound-off' | 'sound-blocked' | 'sound-low' }
  | { kind: 'engine-missing' | 'voice-missing' | 'voice-unsure' | 'needs-check'; language: AppLanguage };

/**
 * The one thing most worth fixing. Ordered by how much it costs the patient:
 * silence first, then a missing voice, then being hard to hear, and last the
 * sound check, which is a precaution and not a fault.
 */
export function speechBanner(
  sound: SoundStatus,
  settings: AppSettings,
  capabilities: Record<AppLanguage, LanguageSpeechCapability>,
): SpeechBanner | undefined {
  if (sound === 'off') return { kind: 'sound-off' };
  if (sound === 'blocked') return { kind: 'sound-blocked' };

  const languages = resolveSpeechLanguages(settings.language, settings);
  const missing = languages.find((language) => capabilities[language].status === 'unavailable');
  if (missing) {
    const noEngine = capabilities[missing].issue === 'engine-missing';
    return { kind: noEngine ? 'engine-missing' : 'voice-missing', language: missing };
  }
  const unsure = languages.find((language) => capabilities[language].status === 'degraded');
  if (unsure) return { kind: 'voice-unsure', language: unsure };

  if (sound === 'low') return { kind: 'sound-low' };

  const unchecked = languages.find(
    (language) =>
      capabilities[language].status === 'ready' && !settings.speechCheckConfirmedAt[language],
  );
  return unchecked && { kind: 'needs-check', language: unchecked };
}
