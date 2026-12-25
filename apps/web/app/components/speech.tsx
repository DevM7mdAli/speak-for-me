'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { LandingCopy, Phrase, SiteLanguage } from '@speak-for-me/content';

import { Glyph } from './icon-glyph';

export type SpeechMode = SiteLanguage | 'both';

/** Long enough to read the phrase even when the voice is quick. */
const MIN_VISIBLE_MS = 2200;
/** Some browsers accept an utterance and never start it. */
const START_TIMEOUT_MS = 3500;

interface SpeechContextValue {
  mode: SpeechMode;
  setMode: (mode: SpeechMode) => void;
  speak: (phrase: Phrase, source: HTMLElement, urgent?: boolean) => void;
}

const SpeechContext = createContext<SpeechContextValue | null>(null);

export function useSpeech() {
  const value = useContext(SpeechContext);
  if (!value) throw new Error('useSpeech must be used inside SpeechProvider');
  return value;
}

/** Prefers a voice on the device, as the app does, so the words stay here. */
function findVoice(language: SiteLanguage) {
  const voices = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang.toLowerCase().startsWith(language));
  return voices.find((voice) => voice.localService) ?? voices[0];
}

interface Playback {
  parts: { language: SiteLanguage; text: string }[];
  urgent: boolean;
  status: 'speaking' | 'silent';
}

/**
 * The app's phrase channel, working in the page: a phrase is spoken and fills
 * the screen while it is. If the browser cannot say it, the phrase stays up
 * and the screen says why, which is what the app does at the bedside.
 */
export function SpeechProvider({
  language,
  copy,
  children,
}: {
  language: SiteLanguage;
  copy: LandingCopy['board'];
  children: ReactNode;
}) {
  const [mode, setMode] = useState<SpeechMode>('both');
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [origin, setOrigin] = useState<CSSProperties>({});
  const dialog = useRef<HTMLDialogElement>(null);
  /** Callbacks from an earlier phrase must not close a later one. */
  const run = useRef(0);
  const timers = useRef<number[]>([]);

  const stop = useCallback(() => {
    run.current += 1;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    window.speechSynthesis?.cancel();
  }, []);

  useEffect(() => {
    // Chrome loads its voices on first request, so ask before the first tap.
    window.speechSynthesis?.getVoices();
    return stop;
  }, [stop]);

  const speak = useCallback(
    (phrase: Phrase, source: HTMLElement, urgent = false) => {
      stop();
      const id = run.current;
      const later = (action: () => void, delay: number) => {
        timers.current.push(window.setTimeout(() => id === run.current && action(), delay));
      };

      const other: SiteLanguage = language === 'en' ? 'ar' : 'en';
      const order: SiteLanguage[] = mode === 'both' ? [language, other] : [mode];
      const speakable = window.speechSynthesis
        ? order.flatMap((lang) => {
            const voice = findVoice(lang);
            return voice ? [{ lang, voice }] : [];
          })
        : [];

      const box = source.getBoundingClientRect();
      setOrigin({
        '--from-top': `${Math.max(0, box.top)}px`,
        '--from-right': `${Math.max(0, window.innerWidth - box.right)}px`,
        '--from-bottom': `${Math.max(0, window.innerHeight - box.bottom)}px`,
        '--from-left': `${Math.max(0, box.left)}px`,
      } as CSSProperties);
      setPlayback({
        parts: order.map((lang) => ({ language: lang, text: phrase[lang] })),
        urgent,
        status: speakable.length > 0 ? 'speaking' : 'silent',
      });
      dialog.current?.showModal();
      if (speakable.length === 0) return;

      const openedAt = Date.now();
      let started = false;
      const fail = () => {
        if (id === run.current) setPlayback((now) => now && { ...now, status: 'silent' });
      };

      speakable.forEach(({ lang, voice }, index) => {
        const utterance = new SpeechSynthesisUtterance(phrase[lang]);
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = 0.9;
        utterance.onstart = () => {
          started = true;
        };
        utterance.onerror = fail;
        if (index === speakable.length - 1) {
          utterance.onend = () =>
            later(
              () => dialog.current?.close(),
              Math.max(700, MIN_VISIBLE_MS - (Date.now() - openedAt)),
            );
        }
        window.speechSynthesis.speak(utterance);
      });
      later(() => !started && fail(), START_TIMEOUT_MS);
    },
    [language, mode, stop],
  );

  const value = useMemo(() => ({ mode, setMode, speak }), [mode, speak]);
  const long = playback?.parts.some((part) => part.text.length > 20);

  return (
    <SpeechContext value={value}>
      {children}
      <dialog
        ref={dialog}
        onClose={stop}
        style={origin}
        aria-label={playback?.parts[0].text}
        className={`speaking m-0 h-dvh max-h-none w-screen max-w-none p-6 sm:p-10 ${
          playback?.urgent ? 'bg-danger text-on-danger' : 'bg-ground text-ink'
        } short:py-4`}
      >
        <div className="mx-auto flex h-full max-w-7xl flex-col items-center gap-6 text-center short:gap-2">
          <div className={`flex flex-col items-center gap-2 short:flex-row ${playback?.urgent ? '' : 'text-primary'}`}>
            <Glyph name="speaker" className="h-12 w-12 shrink-0 short:h-8 short:w-8 rtl:-scale-x-100" />
            <p role="status" className="max-w-[44ch] text-lead font-bold">
              {playback?.status === 'silent' ? copy.noVoice : copy.speaking}
            </p>
          </div>

          <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center-safe gap-4 overflow-y-auto short:gap-1">
            {playback?.parts.map((part, index) => (
              <p
                key={part.language}
                lang={part.language}
                dir={part.language === 'ar' ? 'rtl' : 'ltr'}
                className={`font-bold text-balance ${
                  index === 0 ? (long ? 'text-room-long short:text-[12vh]' : 'text-room short:text-[15vh]') : 'text-room-second opacity-85 short:text-[9vh]'
                }`}
              >
                {part.text}
              </p>
            ))}
          </div>

          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="min-h-16 w-full max-w-xl shrink-0 rounded-control border-2 border-border bg-surface px-6 pt-1 short:min-h-12 text-lead font-medium text-ink"
          >
            {copy.close}
          </button>
        </div>
      </dialog>
    </SpeechContext>
  );
}
