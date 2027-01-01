const mockState = { volume: 0, muted: false, blocked: false };

jest.mock('../../../modules/sound-output', () => ({
  __esModule: true,
  default: { getState: () => ({ ...mockState }) },
}));

jest.mock('expo-speech', () => ({
  // The engine reports success: it has no idea the volume is at zero.
  speak: (_text: string, options: { onStart?: () => void; onDone?: () => void }) => {
    options.onStart?.();
    options.onDone?.();
  },
  stop: jest.fn().mockResolvedValue(undefined),
  getAvailableVoicesAsync: jest.fn().mockResolvedValue([]),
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

import { speechOverlayMode } from '../speechOverlay';
import { useSpeechStore } from '../speechStore';

const ready = { status: 'ready' as const, voices: [] };
const say = () =>
  useSpeechStore.getState().speak([{ text: 'Call the nurse', language: 'en' }], { emergency: true });

/**
 * At zero volume every phrase "succeeds", and the screen used to close a
 * second later: no sound, then no text, and nothing to say it went unheard.
 */
describe('speaking on a phone nobody can hear', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    Object.assign(mockState, { volume: 0, muted: false, blocked: false });
    useSpeechStore.setState({ capabilities: { en: ready, ar: ready } });
  });
  afterEach(() => {
    useSpeechStore.getState().dismissPlayback();
    jest.useRealTimers();
  });

  it('keeps the phrase on screen until someone closes it', async () => {
    expect(await say()).toBe(false);
    await jest.advanceTimersByTimeAsync(60_000);

    const { playback } = useSpeechStore.getState();
    expect(playback.error).toBe('sound-off');
    expect(speechOverlayMode(playback)).toBe('failed');
  });

  it('does the same when Do Not Disturb silences it', async () => {
    Object.assign(mockState, { volume: 1, blocked: true });
    expect(await say()).toBe(false);
  });

  it('closes as usual when the phrase could be heard, even quietly', async () => {
    mockState.volume = 0.2;
    expect(await say()).toBe(true);
    await jest.advanceTimersByTimeAsync(2_000);
    expect(speechOverlayMode(useSpeechStore.getState().playback)).toBe('hidden');
  });
});
