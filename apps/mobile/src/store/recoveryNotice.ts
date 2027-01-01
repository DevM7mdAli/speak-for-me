import { create } from 'zustand';

/** What has just started working again. */
export type Recovery = 'sound' | 'speech';

const VISIBLE_MS = 6000;
let timer: ReturnType<typeof setTimeout> | undefined;

interface RecoveryNoticeState {
  recovered?: Recovery;
}

/**
 * A short "it works again" after a warning clears. Someone who has just
 * turned the sound up, or come back from device settings, needs to see that
 * it worked; a warning that quietly disappears does not tell them.
 */
export const useRecoveryNotice = create<RecoveryNoticeState>(() => ({}));

export function announceRecovery(recovered: Recovery) {
  if (timer) clearTimeout(timer);
  useRecoveryNotice.setState({ recovered });
  timer = setTimeout(() => useRecoveryNotice.setState({ recovered: undefined }), VISIBLE_MS);
}
