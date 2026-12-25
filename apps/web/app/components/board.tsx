'use client';

import { boardEmergencies, boardPhrases, type LandingCopy, type Phrase, type SiteLanguage } from '@speak-for-me/content';

import { Glyph } from './icon-glyph';
import { useSpeech, type SpeechMode } from './speech';

const MODES: SpeechMode[] = ['en', 'ar', 'both'];

/** The phrase in the reader's language, with the other one under it. */
function Bilingual({
  phrase,
  language,
  className = '',
  muted = false,
}: {
  phrase: Phrase;
  language: SiteLanguage;
  className?: string;
  muted?: boolean;
}) {
  const other = language === 'en' ? 'ar' : 'en';
  return (
    <span className={`flex flex-col ${className}`}>
      <span className="font-bold">{phrase[language]}</span>
      <span lang={other} dir={other === 'ar' ? 'rtl' : 'ltr'} className={`text-[0.78em] ${muted ? 'text-muted' : ''}`}>
        {phrase[other]}
      </span>
    </span>
  );
}

/**
 * The communication board, at the size it has on the phone or larger. Same
 * colours, borders, icons and wording as the app's own tiles.
 */
export function Board({ language, copy }: { language: SiteLanguage; copy: LandingCopy['board'] }) {
  const { mode, setMode, speak } = useSpeech();
  const [nurse, breathe] = boardEmergencies;

  return (
    <section aria-label={copy.label} className="flex flex-col gap-3 sm:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <p className="text-small text-muted">{copy.note}</p>
        <fieldset className="flex items-center gap-3">
          <legend className="float-start text-small font-medium">{copy.sayIn}</legend>
          <div className="flex rounded-control border-2 border-border bg-surface p-1">
            {MODES.map((value) => (
              <label
                key={value}
                className="grid min-h-10 cursor-pointer place-items-center rounded-[11px] px-4 pt-0.5 text-small font-medium has-checked:bg-primary has-checked:text-on-primary has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
              >
                <input
                  type="radio"
                  name="speech-mode"
                  value={value}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                  className="sr-only"
                />
                {copy.modes[value]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="grid gap-3 sm:gap-4 md:grid-cols-[1.7fr_1fr]">
        <button
          type="button"
          onClick={(event) => speak(nurse, event.currentTarget, true)}
          className="press flex min-h-32 items-center gap-5 rounded-control bg-danger px-6 py-5 text-start sm:px-8 text-h2 leading-tight text-on-danger"
        >
          <Glyph name="speaker" className="h-14 w-14 shrink-0 rtl:-scale-x-100" />
          {/* Wide enough on a desk for the languages to face each other. */}
          <Bilingual
            phrase={nurse}
            language={language}
            className="items-start lg:flex-1 lg:flex-row lg:items-baseline lg:justify-between lg:gap-6"
          />
        </button>
        <button
          type="button"
          onClick={(event) => speak(breathe, event.currentTarget, true)}
          className="press flex min-h-24 items-center gap-4 rounded-control border-3 border-danger bg-surface px-6 py-4 text-start sm:px-8 text-h3 leading-tight text-danger"
        >
          <Glyph name="lungs" className="h-10 w-10 shrink-0" />
          <Bilingual phrase={breathe} language={language} className="items-start" />
        </button>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
        {boardPhrases.map((phrase) => (
          <li key={phrase.en} className="flex">
            <button
              type="button"
              onClick={(event) => speak(phrase, event.currentTarget)}
              className="press flex min-h-40 w-full flex-col items-center gap-3 rounded-control border-2 border-tile bg-surface px-3 py-5 text-center leading-snug"
            >
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-ground text-tile-icon">
                <Glyph name={phrase.icon} className="h-8 w-8" />
              </span>
              <Bilingual phrase={phrase} language={language} muted />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
