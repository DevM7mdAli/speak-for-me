const mockNative = {
  state: { volume: 1, muted: false, blocked: false },
  accepts: true,
  broken: false,
  listener: undefined as undefined | (() => void),
};

jest.mock('../../../modules/sound-output', () => ({
  __esModule: true,
  default: {
    getState: () => {
      if (mockNative.broken) throw new Error('no audio service');
      return mockNative.state;
    },
    refresh: async () => mockNative.state,
    raise: async () => {
      if (mockNative.accepts) mockNative.state = { volume: 1, muted: false, blocked: false };
      return mockNative.state;
    },
    addListener: (_event: string, listener: () => void) => {
      mockNative.listener = listener;
      return { remove: () => (mockNative.listener = undefined) };
    },
  },
}));

import { AppState } from 'react-native';

import { useRecoveryNotice } from '../recoveryNotice';
import { soundStatus, useSoundOutputStore, watchSoundOutput } from '../soundOutputStore';

const device = (volume: number, over = {}) => {
  mockNative.state = { volume, muted: false, blocked: false, ...over };
};
const store = () => useSoundOutputStore.getState();

beforeEach(() => {
  jest.useFakeTimers();
  AppState.currentState = 'active';
  device(1);
  mockNative.accepts = true;
  mockNative.broken = false;
  store().read();
  useRecoveryNotice.setState({ recovered: undefined });
});
afterEach(() => jest.useRealTimers());

describe('what the volume means for the patient', () => {
  it.each([
    [{ volume: 1, muted: false, blocked: false }, 'ok'],
    [{ volume: 0.5, muted: false, blocked: false }, 'ok'],
    [{ volume: 0.33, muted: false, blocked: false }, 'low'],
    [{ volume: 0, muted: false, blocked: false }, 'off'],
    [{ volume: 1, muted: true, blocked: false }, 'off'],
    [{ volume: 1, muted: false, blocked: true }, 'blocked'],
    // Raising the volume would not help, so this must not offer to.
    [{ volume: 0, muted: false, blocked: true }, 'blocked'],
  ])('%j is %s', (state, expected) => {
    expect(soundStatus(state)).toBe(expected);
  });

  it('does not call an unreadable volume silent', () => {
    mockNative.broken = true;
    expect(store().read()).toBe('unknown');
  });
});

describe('turning the sound up', () => {
  it('confirms it once the device has done it', async () => {
    device(0);
    store().read();
    expect(await store().raise()).toBe(true);
    expect(store().status).toBe('ok');
    expect(useRecoveryNotice.getState().recovered).toBe('sound');
  });

  it('sends the person to the volume buttons when the device refuses', async () => {
    device(0);
    store().read();
    mockNative.accepts = false;
    expect(await store().raise()).toBe(false);
    expect(store().raiseFailed).toBe(true);

    device(0.8);
    store().read();
    expect(store().raiseFailed).toBe(false);
  });
});

describe('watching the volume', () => {
  it('hears about a volume key straight away', () => {
    const stop = watchSoundOutput();
    device(0);
    mockNative.listener?.();
    expect(store().status).toBe('off');
    stop();
    expect(mockNative.listener).toBeUndefined();
  });

  it('clears a warning even when the device reports nothing', () => {
    device(0);
    const stop = watchSoundOutput();
    expect(store().status).toBe('off');
    device(1);
    jest.advanceTimersByTime(2_000);
    expect(store().status).toBe('ok');
    stop();
  });
});
