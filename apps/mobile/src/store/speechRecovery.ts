import { AppState } from 'react-native';

import { resolveSpeechLanguages } from '@/i18n/speechLanguage';
import { useSettingsStore } from './settingsStore';
import { useSpeechStore } from './speechStore';

const RECHECK_MS = 5000;

/** True while a language this phone speaks has no working voice. */
function needsRecheck() {
  const { settings } = useSettingsStore.getState();
  const { capabilities } = useSpeechStore.getState();
  return resolveSpeechLanguages(settings.language, settings).some((language) => {
    const { status, issue } = capabilities[language];
    return status === 'unavailable' || issue === 'check-failed';
  });
}

/**
 * Looks for the voice again until it is back.
 *
 * Android's speech engine goes away while it updates, and a voice may still
 * be downloading when the caregiver returns from device settings. Checking
 * only when the app is opened left the warning up, and speech off, on a
 * phone that had already recovered.
 */
export function watchSpeechRecovery(): () => void {
  const timer = setInterval(() => {
    if (AppState.currentState === 'active' && needsRecheck()) {
      void useSpeechStore.getState().checkCapabilities();
    }
  }, RECHECK_MS);
  return () => clearInterval(timer);
}
