const mockSpeak = jest.fn();

jest.mock('expo-speech', () => ({
  speak: (...args: unknown[]) => mockSpeak(...args),
  stop: jest.fn().mockResolvedValue(undefined),
  getAvailableVoicesAsync: jest.fn().mockRejectedValue(new Error('engine not ready')),
  VoiceQuality: { Enhanced: 'Enhanced', Default: 'Default' },
}));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Medium: 'Medium' },
  NotificationFeedbackType: { Error: 'Error' },
}));

jest.mock('@/data/repositories', () => ({
  phraseRepository: {},
  settingsRepository: { get: jest.fn(), save: jest.fn(), reset: jest.fn() },
}));

import { Platform } from 'react-native';

import { useSpeechStore } from '../speechStore';

/**
 * With no voice list the app can only name a language. Android's
 * expo-speech drops a tag with a region and uses the phone's language
 * instead, so Arabic would be read by an English voice without any error.
 */
describe('speaking after the voice check has failed', () => {
  const platform = Platform.OS;

  afterEach(() => {
    Platform.OS = platform;
    useSpeechStore.getState().dismissPlayback();
    mockSpeak.mockClear();
  });

  const requestedLanguage = async (os: typeof Platform.OS, language: 'en' | 'ar') => {
    Platform.OS = os;
    await useSpeechStore.getState().checkCapabilities();
    expect(useSpeechStore.getState().capabilities[language].status).toBe('degraded');

    void useSpeechStore.getState().speak([{ text: 'أحتاج الممرض', language }]);
    await new Promise<void>((resolve) => setImmediate(() => resolve()));

    expect(mockSpeak).toHaveBeenCalledTimes(1);
    return mockSpeak.mock.calls[0][1].language;
  };

  it('asks Android for the bare language it accepts', async () => {
    expect(await requestedLanguage('android', 'ar')).toBe('ar');
    useSpeechStore.getState().dismissPlayback();
    mockSpeak.mockClear();
    expect(await requestedLanguage('android', 'en')).toBe('en');
  });

  it('asks iOS for the full locale it matches on', async () => {
    expect(await requestedLanguage('ios', 'ar')).toBe('ar-SA');
  });
});
