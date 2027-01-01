import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { useAnnounce } from '@/hooks/useAnnounce';
import { useSoundOutputStore } from '@/store/soundOutputStore';
import { useAppColors } from '@/theme/useAppColors';
import { AppText } from './AppText';
import { BigButton } from './BigButton';

interface TurnSoundUpButtonProps {
  /** Runs once the sound is confirmed on, for example to say the phrase again. */
  onRaised?: () => void;
  label?: string;
  /** Sits on the red emergency ground. */
  onDanger?: boolean;
}

/**
 * Turns the volume up fully. When the device refuses, the button stays and
 * the instruction to use the volume buttons appears under it.
 */
export function TurnSoundUpButton({ onRaised, label, onDanger = false }: TurnSoundUpButtonProps) {
  const { t } = useTranslation();
  const colors = useAppColors();
  const raise = useSoundOutputStore((state) => state.raise);
  const raiseFailed = useSoundOutputStore((state) => state.raiseFailed);
  const text = label ?? t('sound.turnUp');

  useAnnounce(raiseFailed ? t('sound.useButtons') : undefined);

  const press = async () => {
    if (await raise()) onRaised?.();
  };

  return (
    <>
      <BigButton
        onPress={() => void press()}
        accessibilityLabel={text}
        tone={onDanger ? 'default' : 'primary'}
        minSize={64}
        className="flex-row gap-3 px-4 py-2"
      >
        <MaterialCommunityIcons
          name="volume-plus"
          size={30}
          color={onDanger ? colors.primary : colors.onPrimary}
        />
        <AppText
          weight="bold"
          tone={onDanger ? 'primary' : 'onPrimary'}
          className="shrink text-center"
        >
          {text}
        </AppText>
      </BigButton>
      {raiseFailed && (
        <AppText
          size="sm"
          weight="bold"
          tone={onDanger ? 'onDanger' : 'danger'}
          className="text-center"
          accessibilityLiveRegion="assertive"
        >
          {t('sound.useButtons')}
        </AppText>
      )}
    </>
  );
}
