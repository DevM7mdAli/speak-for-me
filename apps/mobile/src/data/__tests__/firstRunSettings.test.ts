import { getLocales } from 'expo-localization';

import { LocalSettingsRepository } from '../repositories/LocalSettingsRepository';

const mockGetFirst = jest.fn();

jest.mock('expo-localization', () => ({ getLocales: jest.fn(() => [{ languageCode: 'en' }]) }));
jest.mock('../database', () => ({
  getDatabase: async () => ({ getFirstAsync: mockGetFirst }),
}));

const phoneSpeaks = (languageCode: string) =>
  jest.mocked(getLocales).mockReturnValue([{ languageCode }] as unknown as ReturnType<typeof getLocales>);

describe('language on an install where nobody has chosen one', () => {
  beforeEach(() => mockGetFirst.mockResolvedValue(null));

  it.each([
    ['ar', 'ar'],
    ['en', 'en'],
    ['fr', 'en'],
  ])('a phone set to %s opens in %s', async (phone, expected) => {
    phoneSpeaks(phone);
    expect((await new LocalSettingsRepository().get()).language).toBe(expected);
  });

  it('an unreadable settings row falls back to the phone language too', async () => {
    phoneSpeaks('ar');
    mockGetFirst.mockResolvedValue({ value: '{broken' });
    expect((await new LocalSettingsRepository().get()).language).toBe('ar');
  });

  it('never overrides a language the caregiver chose', async () => {
    phoneSpeaks('ar');
    mockGetFirst.mockResolvedValue({ value: JSON.stringify({ language: 'en' }) });
    expect((await new LocalSettingsRepository().get()).language).toBe('en');
  });
});
