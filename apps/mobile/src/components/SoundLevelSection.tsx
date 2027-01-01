import { Linking, Platform, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { type SoundStatus, useSoundOutputStore } from '@/store/soundOutputStore';
import { useAppColors } from '@/theme/useAppColors';
import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { TurnSoundUpButton } from './TurnSoundUpButton';

const TITLE: Record<SoundStatus, string> = {
  ok: 'sound.goodTitle',
  low: 'sound.lowTitle',
  off: 'sound.offTitle',
  blocked: 'sound.blockedTitle',
  unknown: 'sound.unknownTitle',
};

function openDoNotDisturbSettings() {
  return Linking.sendIntent('android.settings.ZEN_MODE_SETTINGS').catch(() =>
    Linking.openSettings(),
  );
}

/** The live volume, for the caregiver setting the device up. */
export function SoundLevelSection() {
  const { t } = useTranslation();
  const colors = useAppColors();
  const status = useSoundOutputStore((state) => state.status);
  const volume = useSoundOutputStore((state) => state.volume);

  if (Platform.OS === 'web') return null;

  const good = status === 'ok';
  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <MaterialCommunityIcons
          name={good ? 'check-circle' : 'alert-circle'}
          size={28}
          color={good ? colors.success : colors.danger}
        />
        <View className="flex-1">
          <AppText weight="bold">{t(TITLE[status])}</AppText>
          {volume !== undefined && (
            <AppText size="sm" weight="medium" tone={good ? 'success' : 'danger'}>
              {t('sound.level', { percent: Math.round(volume * 100) })}
            </AppText>
          )}
        </View>
      </View>

      {(status === 'off' || status === 'low') && <TurnSoundUpButton />}

      {status === 'blocked' && (
        <BigButton
          onPress={() => void openDoNotDisturbSettings()}
          accessibilityLabel={t('sound.openBlockedSettings')}
          tone="primary"
          minSize={64}
          className="px-4 py-2"
        >
          <AppText weight="bold" tone="onPrimary" className="text-center">
            {t('sound.openBlockedSettings')}
          </AppText>
        </BigButton>
      )}
    </View>
  );
}
