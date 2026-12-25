const mockVoices = jest.fn();

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn().mockResolvedValue(undefined),
  getAvailableVoicesAsync: () => mockVoices(),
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

import { useSpeechStore } from '../speechStore';

const voice = (identifier: string, language: string, quality = 'Default') => ({
  identifier,
  name: identifier,
  language,
  quality,
});

const resolved = async (voices: ReturnType<typeof voice>[]) => {
  mockVoices.mockResolvedValue(voices);
  await useSpeechStore.getState().checkCapabilities();
  return useSpeechStore.getState().capabilities.ar.resolvedVoiceId;
};

/** A network voice is silent the moment the ward loses its connection. */
describe('automatic voice choice', () => {
  it('prefers a voice on the device over a better one on a server', async () => {
    expect(
      await resolved([
        voice('ar-xa-x-arc-network', 'ar-SA', 'Enhanced'),
        voice('ar-xa-x-arc-local', 'ar-EG'),
      ]),
    ).toBe('ar-xa-x-arc-local');
  });

  it('still uses a network voice when it is the only one', async () => {
    expect(await resolved([voice('ar-xa-x-arc-network', 'ar-SA')])).toBe('ar-xa-x-arc-network');
  });

  it('otherwise keeps choosing by accent, then quality', async () => {
    expect(
      await resolved([
        voice('egypt', 'ar-EG', 'Enhanced'),
        voice('saudi', 'ar-SA'),
        voice('saudi-enhanced', 'ar-SA', 'Enhanced'),
      ]),
    ).toBe('saudi-enhanced');
  });
});
