import { seedPhrasesByCategory } from '@/data/seedFallback';
import ar from '../ar.json';
import en from '../en.json';

/**
 * The home button's label and the phrase it speaks live in different files.
 * They drifted: the Arabic button used a wording the phrase set had already
 * rejected, so the patient read one sentence and the room heard another.
 */
describe('emergency buttons say what they show', () => {
  const emergency = seedPhrasesByCategory().emergency;
  const phrase = (text: string) => emergency.find((entry) => entry.text.en === text)!.text;

  it.each([
    ['en', en],
    ['ar', ar],
  ] as const)('in %s', (language, strings) => {
    const nurse = phrase('Call the nurse')[language];
    const breathing = phrase("I can't breathe well")[language];
    expect(strings.home.callNurse).toBe(nurse);
    expect(strings.home.breathingEmergency).toBe(breathing);
    expect(strings.a11y.emergencyButton.startsWith(nurse)).toBe(true);
    expect(strings.a11y.breathingEmergencyButton.startsWith(breathing)).toBe(true);
  });
});
