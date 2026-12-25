'use client';

import { phraseCategories, type SiteLanguage } from '@speak-for-me/content';

import { useSpeech } from './speech';

/** Emergencies first; the rest in the order that fills three even columns. */
const ORDER = [
  'emergency',
  'airway',
  'emotions',
  'pain-body',
  'people',
  'basic-needs',
  'questions',
];
const ordered = phraseCategories.toSorted((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

/** Everything the app ships with, in both languages, each line speakable. */
export function PhraseList({ language }: { language: SiteLanguage }) {
  const { speak } = useSpeech();
  const other = language === 'en' ? 'ar' : 'en';

  return (
    <div className="gap-x-12 md:columns-2 xl:columns-3">
      {ordered.map((category) => {
        const urgent = category.id === 'emergency';
        return (
          <section key={category.id} className="mb-10 break-inside-avoid">
            <h3 className={`text-lead font-bold ${urgent ? 'text-danger' : 'text-primary'}`}>
              {category[language]}
            </h3>
            <ul className="mt-2">
              {category.phrases.map((phrase) => (
                <li key={phrase.en} className="border-t border-hairline">
                  <button
                    type="button"
                    onClick={(event) => speak(phrase, event.currentTarget, urgent)}
                    className="-mx-3 flex min-h-12 w-[calc(100%+1.5rem)] items-center justify-between gap-6 rounded-lg px-3 py-2 text-start hover:bg-sunken"
                  >
                    <span className="font-medium">{phrase[language]}</span>
                    <span
                      lang={other}
                      dir={other === 'ar' ? 'rtl' : 'ltr'}
                      className="shrink-0 text-muted max-sm:max-w-[45%] max-sm:shrink"
                    >
                      {phrase[other]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
