import { DEFAULT_SETTINGS } from '@/data/models';
import { bedsideReadiness } from '../readiness';
import { speechBanner } from '../speechBanner';

const ready = { status: 'ready' as const, voices: [] };
const noEngine = { status: 'unavailable' as const, issue: 'engine-missing' as const, voices: [] };
const unsure = { status: 'degraded' as const, voices: [] };
const settings = { ...DEFAULT_SETTINGS, speechLanguage: 'en' as const };
const checked = { ...settings, speechCheckConfirmedAt: { en: '2026-01-01T00:00:00.000Z' } };
const kind = (...args: Parameters<typeof speechBanner>) => speechBanner(...args)?.kind;

describe('which warning is shown', () => {
  it('puts silence ahead of everything else', () => {
    expect(kind('off', settings, { en: noEngine, ar: noEngine })).toBe('sound-off');
    expect(kind('blocked', settings, { en: noEngine, ar: noEngine })).toBe('sound-blocked');
  });

  it('then a missing voice, then low volume, then the sound check', () => {
    expect(kind('low', settings, { en: noEngine, ar: ready })).toBe('engine-missing');
    expect(kind('low', settings, { en: unsure, ar: ready })).toBe('voice-unsure');
    expect(kind('low', settings, { en: ready, ar: ready })).toBe('sound-low');
    expect(kind('ok', settings, { en: ready, ar: ready })).toBe('needs-check');
  });

  it('shows nothing when all is well or the volume cannot be read', () => {
    expect(kind('ok', checked, { en: ready, ar: noEngine })).toBeUndefined();
    expect(kind('unknown', checked, { en: ready, ar: ready })).toBeUndefined();
  });
});

describe('the volume in the bedside checklist', () => {
  const item = (sound: Parameters<typeof bedsideReadiness>[2]) =>
    bedsideReadiness(checked, { en: ready, ar: ready }, sound).items.find((i) => i.id === 'volume');

  it('passes only when it is high enough, and makes no claim when unread', () => {
    expect(item('ok')?.done).toBe(true);
    expect(item('low')?.done).toBe(false);
    expect(item('off')?.done).toBe(false);
    expect(item('unknown')).toBeUndefined();
  });
});
