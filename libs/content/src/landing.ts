import phraseData from './phrases.json';

export type SiteLanguage = 'en' | 'ar';

export interface Phrase {
  en: string;
  ar: string;
}

export interface PhraseCategory extends Phrase {
  id: string;
  phrases: Phrase[];
}

/**
 * Every phrase the app ships with, in the app's own order.
 *
 * A copy of `apps/mobile/src/data/seed/phrases.en-ar.json` without its
 * internal notes, so the site never depends on the app. A test in
 * `apps/mobile/src/data/__tests__` fails when the two differ. The set is a
 * draft awaiting clinical sign-off, and the page says so beside the list.
 */
export const phraseCategories: PhraseCategory[] = phraseData;

export const phraseCount = phraseCategories.reduce((sum, c) => sum + c.phrases.length, 0);

const phrase = (en: string): Phrase => {
  const found = phraseCategories.flatMap((c) => c.phrases).find((p) => p.en === en);
  if (!found) throw new Error(`The landing page uses "${en}", which the app does not ship.`);
  return found;
};

/** The board at the top of the page: the app's two emergencies, then common needs. */
export const boardEmergencies = [phrase('Call the nurse'), phrase("I can't breathe well")];

export const boardPhrases = [
  { icon: 'suction', ...phrase('I need suction') },
  { icon: 'tube', ...phrase('The tube hurts') },
  { icon: 'chest', ...phrase('The pain is in my chest') },
  { icon: 'water', ...phrase('I need water') },
  { icon: 'position', ...phrase('I need to change position') },
  { icon: 'family', ...phrase('I want to see my family') },
] as const;

interface Item {
  title: string;
  body: string;
}

export interface LandingCopy {
  name: string;
  metaTitle: string;
  metaDescription: string;
  skip: string;
  nav: { label: string; how: string; phrases: string; limits: string; otherLanguage: string };
  hero: { title: string; lead: string; availability: string };
  board: {
    label: string;
    sayIn: string;
    modes: { en: string; ar: string; both: string };
    note: string;
    speaking: string;
    /** Shown when the browser cannot say it: the phrase stays on screen. */
    noVoice: string;
    close: string;
  };
  how: { title: string; steps: Item[]; screen: string };
  limits: { title: string; lead: string; body: string; touch: Item; disclaimer: string; accessibility: string };
  languages: { title: string; lead: string; body: string; screenEn: string; screenAr: string };
  phrases: { title: string; lead: string; draft: string };
  setup: { title: string; steps: Item[]; screen: string };
  closing: { title: string; body: string; privacy: string; source: string };
  stores: { ios: string; android: string };
  footer: { statement: string; legalLabel: string; disclaimer: string; privacy: string; terms: string; accessibility: string };
}

/** The Arabic is a draft: it needs a native check before it is relied on. */
export const landing: Record<SiteLanguage, LandingCopy> = {
  en: {
    name: 'Speak For Me',
    metaTitle: 'Speak For Me: bedside communication for patients who cannot speak',
    metaDescription:
      'A free English and Arabic communication aid for intubated, ventilated and post-surgical patients. Tap a phrase and the phone says it aloud and shows it full screen. No account.',
    skip: 'Skip to content',
    nav: {
      label: 'Main',
      how: 'How it works',
      phrases: 'Phrases',
      limits: 'Limits',
      otherLanguage: 'العربية',
    },
    hero: {
      title: 'For patients who cannot speak',
      lead: 'Tap a phrase. The phone says it aloud in English or Arabic, and shows it large enough to read from across the room.',
      availability: 'Coming to the App Store and Google Play',
    },
    board: {
      label: 'Try the board',
      sayIn: 'Say it in',
      modes: { en: 'English', ar: 'Arabic', both: 'Both' },
      note: 'Try it: this page speaks with your browser’s voice. It does not alert anyone.',
      speaking: 'Speaking…',
      noVoice: 'This browser has no voice for it, so the screen says it instead.',
      close: 'Close',
    },
    how: {
      title: 'If one way fails, the next takes over',
      steps: [
        {
          title: 'It speaks',
          body: 'One tap says the phrase in the device’s own voice, at a speed the caregiver sets.',
        },
        {
          title: 'The screen says it too',
          body: 'The phrase fills the display while it is spoken, for the nurse facing away or the bay full of alarms.',
        },
        {
          title: 'If there is no sound, it vibrates',
          body: 'An emergency phrase that cannot be spoken stays on a red screen, vibrates the phone, and says plainly that no alert was sent.',
        },
        {
          title: 'If the app breaks, four buttons still work',
          body: 'Call the nurse, I can’t breathe well, yes and no do not depend on the database or on the screen that failed.',
        },
      ],
      screen: 'The app while it speaks: “I need suction”, written large in English and Arabic.',
    },
    limits: {
      title: 'This is not a nurse-call system',
      lead: 'The red buttons speak out loud on the device. They do not alert staff, page anyone or connect to any hospital system. If nobody is in the room, nobody is notified.',
      body: 'Keep the patient on the ward’s own call system, and use Speak For Me beside it.',
      touch: {
        title: 'It needs a reliable touch',
        body: 'There is no switch scanning, eye gaze or dwell selection yet, so it cannot help a patient who is unable to tap a large button.',
      },
      disclaimer: 'Read the medical disclaimer',
      accessibility: 'Read the accessibility statement',
    },
    languages: {
      title: 'The patient reads one language. The room hears another.',
      lead: 'A patient can read Arabic while the phone speaks English to the nurse on shift. Or the reverse. Or both, one after the other.',
      body: 'Arabic is laid out right to left throughout, and a caregiver chooses whether the patient speaks in the masculine or the feminine form.',
      screenEn: 'The home screen in English: a red Call the nurse button above large tiles.',
      screenAr: 'The same home screen in Arabic, laid out right to left.',
    },
    phrases: {
      title: `${phraseCount} phrases, ready to tap`,
      lead: 'This is everything the app ships with. Tap any line to hear it. In the app, caregivers can add their own phrases with a photo, and patients can type.',
      draft: 'Draft wording. A clinician and a native Arabic speaker have not signed it off yet.',
    },
    setup: {
      title: 'Set it up before the bedside',
      steps: [
        {
          title: 'Download the voices',
          body: 'On Android, download English and Arabic in the text-to-speech settings. The app then speaks without internet.',
        },
        {
          title: 'Set a caregiver PIN',
          body: 'Settings stay behind it, so a patient cannot change them by accident.',
        },
        {
          title: 'Do the sound check',
          body: 'Play a phrase in each language and confirm that you heard it.',
        },
        {
          title: 'Fit it to the patient',
          body: 'Make the text up to 160% larger, and pick a light, night or high-contrast screen.',
        },
        {
          title: 'Clear it for the next patient',
          body: 'One button removes the last patient’s phrases, favorites and history. The PIN and voices stay.',
        },
      ],
      screen: 'The home screen in the night theme, for a darkened bay.',
    },
    closing: {
      title: 'Free, open source, and it collects nothing',
      body: 'No account and no server of ours. Phrases and photos stay on the device. The one exception is Android’s own speech engine, which may use the internet for a voice you have not downloaded.',
      privacy: 'Read the privacy policy',
      source: 'See the source code',
    },
    stores: { ios: 'Download for iPhone and iPad', android: 'Get it on Google Play' },
    footer: {
      statement:
        'Speak For Me is a communication aid. It speaks a phrase out loud on the device it is installed on. It is not a medical device, and it does not alert staff.',
      legalLabel: 'Legal',
      disclaimer: 'Medical disclaimer',
      privacy: 'Privacy',
      terms: 'Terms',
      accessibility: 'Accessibility',
    },
  },
  ar: {
    name: 'أنا صوتك',
    metaTitle: 'أنا صوتك: تواصل بجانب السرير لمن لا يستطيع الكلام',
    metaDescription:
      'تطبيق مجاني بالعربية والإنجليزية يساعد المرضى على أجهزة التنفس وبعد العمليات الجراحية على التواصل. المس العبارة فينطقها الهاتف ويعرضها بملء الشاشة، بلا حساب.',
    skip: 'انتقل إلى المحتوى',
    nav: {
      label: 'القائمة الرئيسية',
      how: 'كيف يعمل',
      phrases: 'العبارات',
      limits: 'حدود التطبيق',
      otherLanguage: 'English',
    },
    hero: {
      title: 'صوت لمن لا يستطيع الكلام',
      lead: 'المس العبارة، فينطقها الهاتف بصوت مسموع بالعربية أو الإنجليزية، ويعرضها بخط كبير يُقرأ من آخر الغرفة.',
      availability: 'قريباً على App Store وGoogle Play',
    },
    board: {
      label: 'جرّب اللوحة',
      sayIn: 'لغة النطق',
      modes: { en: 'الإنجليزية', ar: 'العربية', both: 'اللغتان معاً' },
      note: 'جرّبها: تنطق هذه الصفحة بصوت متصفحك، ولا تُنبّه أحداً.',
      speaking: 'جارٍ النطق…',
      noVoice: 'لا يوجد صوت لهذه العبارة في متصفحك، لذلك تعرضها الشاشة بدلاً من نطقها.',
      close: 'إغلاق',
    },
    how: {
      title: 'إذا تعذّرت وسيلة، حلّت التالية محلها',
      steps: [
        {
          title: 'ينطق العبارة',
          body: 'لمسة واحدة تنطق العبارة بصوت الجهاز نفسه، بالسرعة التي يحددها مقدم الرعاية.',
        },
        {
          title: 'والشاشة تعرضها أيضاً',
          body: 'تملأ العبارة الشاشة أثناء نطقها، لمن يقف بعيداً أو لا يسمع وسط أصوات الأجهزة.',
        },
        {
          title: 'إذا لم يصدر صوت، يهتز الهاتف',
          body: 'عبارة الطوارئ التي يتعذر نطقها تبقى على شاشة حمراء، ويهتز الهاتف، ويوضح التطبيق أنه لم يُرسل أي تنبيه.',
        },
        {
          title: 'إذا تعطل التطبيق، تبقى أربعة أزرار تعمل',
          body: '«أحتاج الممرض» و«لا أستطيع التنفس جيداً» و«نعم» و«لا» لا تعتمد على قاعدة البيانات ولا على الشاشة التي تعطلت.',
        },
      ],
      screen: 'التطبيق أثناء النطق: «أحتاج شفط الإفرازات» بخط كبير بالعربية والإنجليزية.',
    },
    limits: {
      title: 'هذا ليس نظام استدعاء الممرضين',
      lead: 'الأزرار الحمراء تنطق العبارة بصوت مسموع على الجهاز فقط. لا ترسل تنبيهاً للطاقم، ولا تتصل بأي نظام في المستشفى. إذا لم يكن في الغرفة أحد، فلن يعلم أحد.',
      body: 'أبقِ المريض على نظام الاستدعاء الخاص بالقسم، واستخدم التطبيق إلى جانبه.',
      touch: {
        title: 'يحتاج إلى لمسة ثابتة',
        body: 'لا يدعم التطبيق بعد التحكم بالمفاتيح أو بحركة العين أو بتثبيت المؤشر، لذلك لا يناسب مريضاً لا يستطيع لمس زر كبير.',
      },
      disclaimer: 'إخلاء المسؤولية الطبية (بالإنجليزية)',
      accessibility: 'بيان سهولة الوصول (بالإنجليزية)',
    },
    languages: {
      title: 'المريض يقرأ بلغة، والغرفة تسمع بأخرى',
      lead: 'يقرأ المريض بالعربية بينما ينطق الهاتف بالإنجليزية للممرض المناوب، أو العكس، أو باللغتين تباعاً.',
      body: 'الواجهة العربية من اليمين إلى اليسار بالكامل، ويختار مقدم الرعاية صيغة المذكر أو المؤنث التي يتحدث بها المريض.',
      screenEn: 'الشاشة الرئيسية بالإنجليزية: زر أحمر لطلب الممرض فوق مربعات كبيرة.',
      screenAr: 'الشاشة نفسها بالعربية، من اليمين إلى اليسار.',
    },
    phrases: {
      title: `${phraseCount} عبارة جاهزة للمس`,
      lead: 'هذه كل العبارات التي يأتي بها التطبيق. المس أي سطر لتسمعه. وفي التطبيق يضيف مقدم الرعاية عبارات أخرى مع صورة، ويكتب المريض رسالته بنفسه.',
      draft: 'صياغة أولية لم يعتمدها بعد مختص سريري ولا مراجع لغوي عربي.',
    },
    setup: {
      title: 'جهّزه قبل الوصول إلى السرير',
      steps: [
        {
          title: 'نزّل الأصوات',
          body: 'على Android، نزّل صوت العربية وصوت الإنجليزية من إعدادات تحويل النص إلى كلام، ليعمل النطق بلا إنترنت.',
        },
        {
          title: 'عيّن رمز مقدم الرعاية',
          body: 'تبقى الإعدادات محمية بالرمز، فلا يغيّرها المريض دون قصد.',
        },
        {
          title: 'افحص الصوت',
          body: 'شغّل عبارة بكل لغة وأكّد أنك سمعتها.',
        },
        {
          title: 'اضبطه على حاجة المريض',
          body: 'كبّر النص حتى 160%، واختر شاشة فاتحة أو ليلية أو عالية التباين.',
        },
        {
          title: 'جهّزه للمريض التالي',
          body: 'زر واحد يمسح عبارات المريض السابق ومفضلاته وسجلّه، ويُبقي الرمز والأصوات.',
        },
      ],
      screen: 'الشاشة الرئيسية بالمظهر الليلي، لغرفة خافتة الإضاءة.',
    },
    closing: {
      title: 'مجاني، ومفتوح المصدر، ولا يجمع أي بيانات',
      body: 'بلا حساب وبلا خادم خاص بنا. تبقى العبارات والصور على الجهاز. والاستثناء الوحيد هو محرك النطق في Android، فقد يستخدم الإنترنت لصوت لم تنزّله.',
      privacy: 'سياسة الخصوصية (بالإنجليزية)',
      source: 'الشيفرة المصدرية',
    },
    stores: { ios: 'نزّله على iPhone وiPad', android: 'نزّله من Google Play' },
    footer: {
      statement:
        '«أنا صوتك» وسيلة مساعدة على التواصل. ينطق العبارة بصوت مسموع على الجهاز المثبت عليه. ليس جهازاً طبياً، ولا يُنبّه الطاقم.',
      legalLabel: 'الصفحات القانونية (بالإنجليزية)',
      disclaimer: 'إخلاء المسؤولية الطبية',
      privacy: 'الخصوصية',
      terms: 'الشروط',
      accessibility: 'سهولة الوصول',
    },
  },
};
