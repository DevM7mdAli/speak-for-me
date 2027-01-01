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

import { AppState } from 'react-native';

import { DEFAULT_SETTINGS } from '@/data/models';
import { useRecoveryNotice } from '../recoveryNotice';
import { useSettingsStore } from '../settingsStore';
import { watchSpeechRecovery } from '../speechRecovery';
import { useSpeechStore } from '../speechStore';

const voice = (identifier: string, language: string) => ({
  identifier,
  name: identifier,
  language,
  quality: 'Default',
});
const installed = [voice('laila', 'ar-SA'), voice('samantha', 'en-US')];
const arabic = () => useSpeechStore.getState().capabilities.ar;
const settings = () => useSettingsStore.getState().settings;

describe('the speech engine going away and coming back', () => {
  let stop: () => void;

  beforeEach(() => {
    jest.useFakeTimers();
    AppState.currentState = 'active';
    mockVoices.mockReset();
    useRecoveryNotice.setState({ recovered: undefined });
    useSettingsStore.setState({
      settings: {
        ...DEFAULT_SETTINGS,
        speechLanguage: 'ar',
        preferredVoiceId: { ar: 'laila' },
        speechCheckConfirmedAt: { ar: '2026-01-01T00:00:00.000Z' },
      },
    });
    stop = watchSpeechRecovery();
  });
  afterEach(() => {
    stop();
    jest.useRealTimers();
  });

  it('notices on its own, says so, and keeps what the caregiver set up', async () => {
    mockVoices.mockResolvedValue([]);
    await useSpeechStore.getState().checkCapabilities();
    expect(arabic()).toMatchObject({ status: 'unavailable', issue: 'engine-missing' });
    expect(settings().preferredVoiceId.ar).toBe('laila');

    mockVoices.mockResolvedValue(installed);
    await jest.advanceTimersByTimeAsync(5_000);

    expect(arabic().status).toBe('ready');
    expect(useRecoveryNotice.getState().recovered).toBe('speech');
    expect(settings().preferredVoiceId.ar).toBe('laila');
    expect(settings().speechCheckConfirmedAt.ar).toBeTruthy();
  });

  it('recovers from a check that failed or was too slow', async () => {
    mockVoices.mockRejectedValue(new Error('not bound'));
    await useSpeechStore.getState().checkCapabilities();
    expect(arabic().issue).toBe('check-failed');

    mockVoices.mockResolvedValue(installed);
    await jest.advanceTimersByTimeAsync(5_000);
    expect(arabic().status).toBe('ready');
  });

  it('still forgets a voice that really was removed', async () => {
    mockVoices.mockResolvedValue([installed[1]]);
    await useSpeechStore.getState().checkCapabilities();
    expect(arabic().issue).toBe('no-language-voice');
    expect(settings().preferredVoiceId.ar).toBeUndefined();
    expect(settings().speechCheckConfirmedAt.ar).toBeUndefined();
  });

  it('leaves a working engine alone', async () => {
    mockVoices.mockResolvedValue(installed);
    await useSpeechStore.getState().checkCapabilities();
    await jest.advanceTimersByTimeAsync(30_000);
    expect(mockVoices).toHaveBeenCalledTimes(1);
  });
});
