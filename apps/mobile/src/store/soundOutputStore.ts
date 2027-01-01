import { AppState } from 'react-native';
import { create } from 'zustand';

import SoundOutput, { type SoundOutputState } from '../../modules/sound-output';
import { announceRecovery } from './recoveryNotice';

/**
 * - `off`: nothing will be heard, whatever the speech engine does.
 * - `blocked`: Do Not Disturb silences media. Raising the volume does not help.
 * - `low`: audible up close, but not across a room.
 * - `unknown`: the level could not be read. Never treated as silence, so a
 *   fault here cannot make the app say a phrase went unheard when it did not.
 */
export type SoundStatus = 'unknown' | 'ok' | 'low' | 'off' | 'blocked';

/** Half volume. Phones often ship at about a third, which a ward drowns out. */
const LOW_BELOW = 0.45;
/** How often to look again while there is a warning on screen. */
const RECHECK_MS = 2000;

export function soundStatus(state: SoundOutputState): SoundStatus {
  if (state.blocked) return 'blocked';
  if (state.muted || state.volume <= 0) return 'off';
  return state.volume < LOW_BELOW ? 'low' : 'ok';
}

export function isSilent(status: SoundStatus) {
  return status === 'off' || status === 'blocked';
}

interface SoundOutputStoreState {
  status: SoundStatus;
  /** 0 to 1, when it could be read. */
  volume?: number;
  /** The app tried to raise the volume and the device did not allow it. */
  raiseFailed: boolean;
  /** Reads the level now. Returns it too, for a caller that must decide on it. */
  read: () => SoundStatus;
  /** Turns the sound up fully. False when it is still silent or low after. */
  raise: () => Promise<boolean>;
}

export const useSoundOutputStore = create<SoundOutputStoreState>((set, get) => {
  const apply = (state: SoundOutputState | undefined): SoundStatus => {
    const before = get().status;
    const status = state ? soundStatus(state) : 'unknown';
    const volume = state?.volume;
    if (status === before && volume === get().volume) return status;

    set({
      status,
      volume,
      // The buttons were used, so the instruction to use them is done with.
      raiseFailed: status === 'ok' ? false : get().raiseFailed,
    });
    if (status === 'ok' && (isSilent(before) || before === 'low')) announceRecovery('sound');
    return status;
  };

  return {
    status: 'unknown',
    raiseFailed: false,

    read: () => {
      try {
        return apply(SoundOutput?.getState());
      } catch {
        return apply(undefined);
      }
    },

    raise: async () => {
      let status: SoundStatus;
      try {
        status = apply(await SoundOutput?.raise());
      } catch {
        status = get().read();
      }
      const raised = status === 'ok';
      set({ raiseFailed: !raised });
      return raised;
    },
  };
});

/**
 * Keeps the level current for as long as the app is open: on every change
 * the device reports, each time the app is opened, and every two seconds
 * while a warning is showing, so it clears as soon as it is dealt with even
 * if the device reports nothing.
 */
export function watchSoundOutput(): () => void {
  if (!SoundOutput) return () => {};
  const module = SoundOutput;
  const { read } = useSoundOutputStore.getState();

  const refresh = () => {
    // Read first: refresh() may be slow, and a known level beats none.
    read();
    void module.refresh().then(read, read);
  };
  refresh();

  const change = module.addListener('onChange', () => void read());
  const appState = AppState.addEventListener('change', (next) => {
    if (next === 'active') refresh();
  });
  const recheck = setInterval(() => {
    const { status } = useSoundOutputStore.getState();
    if (status !== 'ok' && AppState.currentState === 'active') read();
  }, RECHECK_MS);

  return () => {
    change.remove();
    appState.remove();
    clearInterval(recheck);
  };
}
