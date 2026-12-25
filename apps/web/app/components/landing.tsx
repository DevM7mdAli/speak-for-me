import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { landing, type LandingCopy, type SiteLanguage } from '@speak-for-me/content';

import homeAr from '../../assets/screens/home-ar.webp';
import homeEn from '../../assets/screens/home-en.webp';
import nightAr from '../../assets/screens/night-ar.webp';
import nightEn from '../../assets/screens/night-en.webp';
import speakingAr from '../../assets/screens/speaking-ar.webp';
import speakingEn from '../../assets/screens/speaking-en.webp';
import { SOURCE_URL, STORE_LINKS } from '../site';
import { Board } from './board';
import { PhraseList } from './phrase-list';
import { SpeechProvider } from './speech';

const SCREENS = {
  en: { speaking: speakingEn, night: nightEn },
  ar: { speaking: speakingAr, night: nightAr },
};

const WIDE = 'mx-auto max-w-7xl px-5 sm:px-10';

/** A real capture of the app. Nothing on the page is a drawing of it. */
function Screen({ src, alt, className = '' }: { src: StaticImageData; alt: string; className?: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      className={`h-auto w-full rounded-[2.25rem] border border-border ${className}`}
    />
  );
}

/** The store links once they exist, and a plain statement until then. */
function Availability({ copy, className }: { copy: LandingCopy; className: string }) {
  const links = (['ios', 'android'] as const).flatMap((store) =>
    STORE_LINKS[store] ? [{ store, href: STORE_LINKS[store] }] : [],
  );
  if (links.length === 0) return <p className="font-bold">{copy.hero.availability}</p>;
  return (
    <ul className="flex flex-wrap gap-3">
      {links.map(({ store, href }) => (
        <li key={store}>
          <a href={href} className={`inline-block rounded-control px-6 py-4 font-bold ${className}`}>
            {copy.stores[store]}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Steps({ steps }: { steps: LandingCopy['how']['steps'] }) {
  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-hairline py-6 first:border-t-0 sm:grid-cols-[4rem_1fr]"
        >
          <span aria-hidden className="text-h3 font-bold leading-tight text-primary">
            {index + 1}
          </span>
          <div>
            <h3 className="text-h3 font-bold">{step.title}</h3>
            <p className="mt-2 max-w-[56ch] text-muted">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Landing({ language }: { language: SiteLanguage }) {
  const copy = landing[language];
  const screens = SCREENS[language];
  const underline = 'self-start border-b-2 border-current pb-0.5 font-bold';

  return (
    <SpeechProvider language={language} copy={copy.board}>
      {/* The page opens as a working board, because trying it explains the
          app faster than describing it. */}
      <div className={`${WIDE} pb-20 pt-8 sm:pt-12 lg:pb-28`}>
        <div className="mb-8 grid gap-x-16 gap-y-5 lg:mb-10 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <h1 className="max-w-[16ch] text-hero font-bold">{copy.hero.title}</h1>
          <div className="flex max-w-[46ch] flex-col gap-4 lg:pb-2">
            <p className="text-lead text-muted">{copy.hero.lead}</p>
            <Availability copy={copy} className="bg-primary text-on-primary" />
          </div>
        </div>
        <Board language={language} copy={copy.board} />
      </div>

      <section id="how" className="scroll-mt-6 bg-sunken">
        <div className={`${WIDE} grid gap-14 py-20 lg:grid-cols-[1fr_20rem] lg:gap-24 lg:py-28`}>
          <div>
            <h2 className="mb-8 max-w-[18ch] text-h1 font-bold">{copy.how.title}</h2>
            <Steps steps={copy.how.steps} />
          </div>
          <div className="mx-auto w-full max-w-72 self-center lg:max-w-none">
            <Screen src={screens.speaking} alt={copy.how.screen} />
          </div>
        </div>
      </section>

      {/* A limitation gets more visual weight than any feature: for this app
          it is what a clinical reader needs to know first. */}
      <section id="limits" className="scroll-mt-0 bg-danger text-on-danger">
        <div className={`${WIDE} grid gap-x-20 gap-y-10 py-20 lg:grid-cols-[1fr_1.1fr] lg:py-28`}>
          <h2 className="max-w-[17ch] text-h1 font-bold">{copy.limits.title}</h2>
          <div className="flex max-w-[58ch] flex-col gap-6">
            <p className="text-lead font-medium">{copy.limits.lead}</p>
            <p>{copy.limits.body}</p>
            <Link href="/legal/medical-disclaimer" className={underline}>
              {copy.limits.disclaimer}
            </Link>
            <div className="mt-6 border-t border-white/40 pt-8">
              <h3 className="text-h3 font-bold">{copy.limits.touch.title}</h3>
              <p className="mt-2">{copy.limits.touch.body}</p>
            </div>
            <Link href="/legal/accessibility" className={underline}>
              {copy.limits.accessibility}
            </Link>
          </div>
        </div>
      </section>

      <section>
        <div className={`${WIDE} grid gap-14 py-20 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-24 lg:py-28`}>
          <div className="mx-auto grid w-full max-w-[36rem] grid-cols-2 gap-4 sm:gap-8 lg:order-last">
            <Screen src={homeAr} alt={copy.languages.screenAr} />
            <Screen src={homeEn} alt={copy.languages.screenEn} className="mt-12 sm:mt-20" />
          </div>
          <div className="flex flex-col gap-6">
            <h2 className="max-w-[17ch] text-h1 font-bold">{copy.languages.title}</h2>
            <p className="max-w-[50ch] text-lead">{copy.languages.lead}</p>
            <p className="max-w-[56ch] text-muted">{copy.languages.body}</p>
          </div>
        </div>
      </section>

      <section id="phrases" className="scroll-mt-6 border-t border-hairline">
        <div className={`${WIDE} py-20 lg:py-28`}>
          <div className="mb-14 grid gap-x-16 gap-y-5 lg:grid-cols-[1fr_1fr] lg:items-end">
            <h2 className="max-w-[14ch] text-h1 font-bold">{copy.phrases.title}</h2>
            <div className="flex max-w-[56ch] flex-col gap-3">
              <p className="text-lead text-muted">{copy.phrases.lead}</p>
              <p className="font-medium text-danger">{copy.phrases.draft}</p>
            </div>
          </div>
          <PhraseList language={language} />
        </div>
      </section>

      <section className="bg-sunken">
        <div className={`${WIDE} grid gap-14 py-20 lg:grid-cols-[20rem_1fr] lg:gap-24 lg:py-28`}>
          <div className="mx-auto w-full max-w-72 self-center max-lg:order-last lg:max-w-none">
            <Screen src={screens.night} alt={copy.setup.screen} className="border-ink" />
          </div>
          <div>
            <h2 className="mb-8 max-w-[16ch] text-h1 font-bold">{copy.setup.title}</h2>
            <Steps steps={copy.setup.steps} />
          </div>
        </div>
      </section>

      <section className="night">
        <div className={`${WIDE} grid gap-x-20 gap-y-8 py-20 lg:grid-cols-2 lg:py-28`}>
          <h2 className="max-w-[16ch] text-h1 font-bold">{copy.closing.title}</h2>
          <div className="flex max-w-[56ch] flex-col gap-7">
            <p className="text-lead text-muted">{copy.closing.body}</p>
            <Availability copy={copy} className="bg-white text-night" />
            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <Link href="/legal/privacy" className={underline}>
                {copy.closing.privacy}
              </Link>
              <a href={SOURCE_URL} className={underline}>
                {copy.closing.source}
              </a>
            </div>
          </div>
        </div>
      </section>
    </SpeechProvider>
  );
}
