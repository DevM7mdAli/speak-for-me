import { type NativeModule, requireOptionalNativeModule } from 'expo';

export interface SoundOutputState {
  /** Level of the volume that speech plays at, 0 to 1. */
  volume: number;
  /** The stream is muted, whatever its level. Always false on iOS. */
  muted: boolean;
  /** Do Not Disturb is set to silence media. Always false on iOS, where it does not. */
  blocked: boolean;
}

declare class SoundOutputModule extends NativeModule<{
  onChange: (state: SoundOutputState) => void;
}> {
  getState(): SoundOutputState;
  /** Makes the next reading current. iOS reports an old level until its audio session is active. */
  refresh(): Promise<SoundOutputState>;
  /** Unmutes and sets the volume to its maximum. Read the returned state: the system may refuse. */
  raise(): Promise<SoundOutputState>;
}

/** Null on web and in any build that does not contain the native module. */
export default requireOptionalNativeModule<SoundOutputModule>('SoundOutput');
