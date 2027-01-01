import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { useAnnounce } from '@/hooks/useAnnounce';
import { useSettings } from '@/hooks/useSettings';
import { useRecoveryNotice } from '@/store/recoveryNotice';
import { useSoundOutputStore } from '@/store/soundOutputStore';
import { type SpeechBanner, speechBanner } from '@/store/speechBanner';
import { useSpeechStore } from '@/store/speechStore';
import { useAppColors } from '@/theme/useAppColors';
import { AppText } from './AppText';
import { TurnSoundUpButton } from './TurnSoundUpButton';

const COPY: Record<SpeechBanner['kind'], { title: string; hint: string }> = {
  'sound-off': { title: 'sound.offTitle', hint: 'sound.offHint' },
  'sound-blocked': { title: 'sound.blockedTitle', hint: 'sound.blockedHint' },
  'sound-low': { title: 'sound.lowTitle', hint: 'sound.lowHint' },
  'engine-missing': { title: 'speech.statusEngineMissing', hint: 'speech.recheckHint' },
  'voice-missing': { title: 'speech.statusUnavailable', hint: 'speech.visualFallbackHint' },
  'voice-unsure': { title: 'speech.statusDegraded', hint: 'speech.visualFallbackHint' },
  'needs-check': { title: 'speech.needsConfirmation', hint: 'speech.visualFallbackHint' },
};

/**
 * Warns while speech cannot be trusted, and says so when it can be again.
 *
 * Follows the speech languages rather than the display language: with the
 * screen in Arabic and the output in English, warning about the Arabic
 * voice would report on one the phone is no longer using.
 *
 * This is a patient screen. Turning the sound up is the only fix offered
 * here; anything that leaves the app for device settings is behind the PIN.
 */
export function SpeechStatusBanner() {
  const { t } = useTranslation();
  const colors = useAppColors();
  const settings = useSettings();
  const capabilities = useSpeechStore((state) => state.capabilities);
  const sound = useSoundOutputStore((state) => state.status);
  const recovered = useRecoveryNotice((state) => state.recovered);

  const banner = speechBanner(sound, settings, capabilities);
  // A precaution can wait a few seconds; a fault cannot.
  const showRecovery = recovered && (!banner || banner.kind === 'needs-check');

  const title = showRecovery
    ? t(recovered === 'sound' ? 'sound.on' : 'speech.working')
    : banner &&
      t(COPY[banner.kind].title, {
        language:
          'language' in banner
            ? t(banner.language === 'en' ? 'settings.english' : 'settings.arabic')
            : undefined,
      });

  useAnnounce(title);

  if (showRecovery) {
    return (
      <View
        accessibilityRole="alert"
        className="mx-4 mb-3 flex-row items-center gap-3 border-s-4 border-success bg-surface p-3"
      >
        <MaterialCommunityIcons name="volume-high" size={28} color={colors.success} />
        <AppText weight="bold" tone="success" className="flex-1">
          {title}
        </AppText>
      </View>
    );
  }

  if (!banner) return null;

  return (
    <View
      accessibilityRole="alert"
      className="mx-4 mb-3 gap-3 border-s-4 border-danger bg-surface p-3"
    >
      <View className="flex-row items-start gap-3">
        <MaterialCommunityIcons
          name={banner.kind === 'sound-low' ? 'volume-low' : 'volume-off'}
          size={28}
          color={colors.danger}
        />
        <View className="flex-1 gap-1">
          <AppText size="sm" weight="bold" tone="danger">
            {title}
          </AppText>
          <AppText size="sm" muted>
            {t(COPY[banner.kind].hint)}
          </AppText>
        </View>
      </View>
      {(banner.kind === 'sound-off' || banner.kind === 'sound-low') && <TurnSoundUpButton />}
    </View>
  );
}
