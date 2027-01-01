import { Modal, ScrollView, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';

import { useAnnounce } from '@/hooks/useAnnounce';
import { useSettings } from '@/hooks/useSettings';
import { speechOverlayMode } from '@/store/speechOverlay';
import { isSilent, useSoundOutputStore } from '@/store/soundOutputStore';
import { useSpeechStore } from '@/store/speechStore';
import { useAppColors } from '@/theme/useAppColors';
import { AppText } from './AppText';
import { BigButton } from './BigButton';
import { TurnSoundUpButton } from './TurnSoundUpButton';

/**
 * The phrase channel.
 *
 * Audio is for the room; this screen is for the person who did not hear
 * it — a nurse facing away, a bay full of alarms, a phone on silent. It is
 * therefore shown for the whole time a phrase is being spoken, not only
 * once speech has already failed, and it deliberately stays mounted across
 * a retry so the text never disappears while someone is holding the phone
 * up to a caregiver.
 */
export function SpeechFeedbackOverlay() {
  const { t } = useTranslation();
  const colors = useAppColors();
  const { theme } = useSettings();
  const playback = useSpeechStore((state) => state.playback);
  const dismissPlayback = useSpeechStore((state) => state.dismissPlayback);
  const speak = useSpeechStore((state) => state.speak);
  const sound = useSoundOutputStore((state) => state.status);

  const mode = speechOverlayMode(playback);
  const failed = mode === 'failed';
  const emergency = playback.emergency;
  // Said from the first moment, not once the silent phrase has finished:
  // "Speaking…" over a phone at zero volume sends the reader away.
  const silent = isSilent(sound);

  const title = failed
    ? t(emergency ? 'speech.emergencyFallback' : silent ? 'sound.showScreen' : 'speech.outputFailed')
    : t(silent ? 'sound.showScreen' : 'speech.speaking');

  /** All of it again, in both languages when there are two. */
  const sayAgain = () =>
    void speak(playback.parts, { emergency: playback.emergency, phraseId: playback.phraseId });

  // accessibilityLiveRegion is Android-only; announce explicitly so a
  // caregiver using VoiceOver hears the failure too.
  useAnnounce(
    mode !== 'hidden' && (failed || silent) ? `${title}. ${playback.text}` : undefined,
  );

  // Emergency keeps its red ground in both modes: the colour is the alarm,
  // and it should not change meaning depending on whether the audio worked.
  const onDanger = emergency;
  const textTone = onDanger ? 'onDanger' : 'default';
  const phraseSize =
    playback.text.length > 160 ? 'lg' : playback.text.length > 80 ? 'xl' : 'display';

  return (
    <Modal
      visible={mode !== 'hidden'}
      animationType="fade"
      onRequestClose={dismissPlayback}
      presentationStyle="fullScreen"
    >
      {/* The red ground flips which clock colour is readable. */}
      {onDanger && <StatusBar style={theme === 'light' ? 'light' : 'dark'} />}
      <View
        accessibilityViewIsModal
        className={`flex-1 items-center gap-4 px-6 pt-safe-offset-6 pb-safe-offset-6 ${onDanger ? 'bg-danger' : 'bg-background'}`}
      >
        <MaterialCommunityIcons
          name={failed && emergency ? 'alert-circle' : failed || silent ? 'volume-off' : 'volume-high'}
          size={64}
          color={onDanger ? colors.onDanger : failed || silent ? colors.danger : colors.primary}
        />

        <AppText
          size="xl"
          weight="bold"
          tone={failed || silent ? textTone : onDanger ? 'onDanger' : 'primary'}
          className="text-center"
          accessibilityLiveRegion="assertive"
        >
          {title}
        </AppText>

        {/* The message itself, at the same size in both modes, centred in
            whatever space the lines and buttons around it leave. When a phrase is spoken in two languages, both are shown: if the
            phone is addressing two readers, so is the screen.
            `grow`, not a minimum height of 100%: that came out taller than
            the space left once the failure lines appear, and on iPhone it
            centred the phrase out of sight. */}
        <ScrollView
          className="w-full flex-1"
          contentContainerClassName="grow items-center justify-center gap-4 px-2"
        >
          {(playback.parts.length > 0
            ? playback.parts
            : [{ text: playback.text, language: playback.language }]
          ).map((part, index) => (
            <AppText
              key={`${part.language}-${index}`}
              size={index === 0 ? phraseSize : 'xl'}
              weight="bold"
              tone={textTone}
              className={`text-center ${index === 0 ? '' : 'opacity-80'}`}
            >
              {part.text}
            </AppText>
          ))}
        </ScrollView>

        {failed && emergency && (
          <AppText size="lg" weight="medium" tone="onDanger" className="text-center">
            {t('speech.noAlertSent')}
          </AppText>
        )}

        {failed && playback.error === 'text-too-long' && (
          <AppText size="md" weight="medium" tone={onDanger ? 'onDanger' : 'danger'}>
            {t('speech.textTooLong')}
          </AppText>
        )}

        {(sound === 'blocked' || (silent && failed && emergency)) && (
          <AppText size="md" weight="medium" tone={textTone} className="text-center">
            {t(sound === 'blocked' ? 'sound.blockedTitle' : 'sound.offTitle')}
          </AppText>
        )}

        <View className="w-full max-w-xl gap-3">
          {sound === 'off' && (
            <TurnSoundUpButton
              label={t('sound.turnUpAndRepeat')}
              onRaised={sayAgain}
              onDanger={onDanger}
            />
          )}
          {failed && sound !== 'off' && (
            <BigButton
              onPress={sayAgain}
              accessibilityLabel={t('speech.tryAgain')}
              haptic={false}
              className="flex-row gap-3 px-4"
            >
              <MaterialCommunityIcons name="volume-high" size={30} color={colors.primary} />
              <AppText size="lg" weight="bold" tone="primary">
                {t('speech.tryAgain')}
              </AppText>
            </BigButton>
          )}
          <BigButton
            onPress={dismissPlayback}
            accessibilityLabel={t('common.close')}
            minSize={64}
            className="px-4"
          >
            <AppText weight="medium">{t('common.close')}</AppText>
          </BigButton>
        </View>
      </View>
    </Modal>
  );
}
