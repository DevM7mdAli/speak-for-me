/**
 * Renders every store listing image. See README.md.
 *
 *   node build.mjs                    build out/ from captures/
 *   node build.mjs --import <raw>     refresh captures/ from a raw capture folder first
 *   node build.mjs --review <dir>     also write one contact strip per set
 *   node build.mjs --only <text>      only outputs whose path contains <text>
 *   node build.mjs --allow-missing    skip or stand in for captures that do not exist yet
 *
 * Playwright is not a dependency of this repo. PLAYWRIGHT_DIR names a folder
 * whose node_modules contains it.
 */
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

import { assertComplete, decode, encode, readHeader } from './png.mjs';
import { dark, light } from '../../../libs/brand/src/index.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'out');
const CAPTURES = join(HERE, 'captures');
const FONTS = join(HERE, '../node_modules/@expo-google-fonts/tajawal');
const ICON = join(HERE, '../assets/images/app-icon-v3.png');
const LANGS = ['en', 'ar'];
const MAX_BYTES = 8 * 1024 * 1024; // Google Play's screenshot limit
const MAX_ALT = 140;

const { values: args } = parseArgs({
  options: {
    import: { type: 'string' },
    review: { type: 'string' },
    only: { type: 'string', default: '' },
    'allow-missing': { type: 'boolean', default: false },
  },
});

const readJson = async (name) => JSON.parse(await readFile(join(HERE, name), 'utf8'));
const copy = await readJson('copy.json');
const layout = await readJson('layout.json');
const template = await readFile(join(HERE, 'template.html'), 'utf8');

const problems = [];
const warnings = [];
const alt = {};
const written = [];

const colour = (token) => {
  const [theme, name] = token.split('.');
  const value = { light, dark }[theme]?.[name];
  if (!value) throw new Error(`${token} is not a libs/brand token`);
  return value;
};

/* ------------------------------------------------------------ the job list */

/** Shared copy, with the tablet or play wording laid over it where a slide has one. */
const slideCopy = (id, lang, variant) => ({ ...copy.slides[id][lang], ...copy.slides[id][lang][variant] });

/** One entry per composed image, with the language's overrides applied. */
function composedJobs() {
  const jobs = [];
  for (const lang of LANGS) {
    for (const [path, set] of Object.entries(layout.sets)) {
      set.slides.forEach((slide, index) => {
        jobs.push({
          ...set,
          ...slide,
          ...slide[lang],
          lang,
          copy: slideCopy(slide.id, lang, set.copy),
          out: `${path.replace('{lang}', lang)}/${String(index + 1).padStart(2, '0')}-${slide.id}.png`,
        });
      });
    }
    const feature = layout.featureGraphic;
    jobs.push({
      ...feature,
      ...feature[lang],
      lang,
      copy: copy.featureGraphic[lang],
      out: feature.out.replace('{lang}', lang),
    });
  }
  return jobs;
}

function plainJobs() {
  return LANGS.flatMap((lang) =>
    Object.entries(layout.plain).flatMap(([path, set]) =>
      layout.plainShots.map((shot, index) => ({
        ...set,
        ...shot,
        lang,
        alt: copy.plain[shot.id]?.[lang].alt ?? slideCopy(shot.id, lang, 'tablet').alt,
        out: `${path.replace('{lang}', lang)}/${String(index + 1).padStart(2, '0')}-${shot.id}.png`,
      })),
    ),
  );
}

const capturePath = (job, name = job.capture) => join(CAPTURES, job.captures, job.lang, name);

/** The capture to use, or null after recording why there is none. */
function findCapture(job) {
  if (existsSync(capturePath(job))) return capturePath(job);
  const label = `${job.captures}/${job.lang}/${job.capture}`;
  const report = args['allow-missing'] ? warnings : problems;
  if (args['allow-missing'] && job.standIn && existsSync(capturePath(job, job.standIn))) {
    warnings.push(`${job.out}: STAND-IN ${job.standIn}, do not upload (missing ${label})`);
    return capturePath(job, job.standIn);
  }
  report.push(`${job.out}: missing capture ${label}`);
  return null;
}

async function importCaptures(from, jobs) {
  const wanted = new Set();
  for (const job of jobs) {
    const names = [job.capture];
    wanted.add(capturePath(job)); // never drop a capture just because this raw folder lacks it
    const source = (name) => join(from, job.captures, job.lang, name);
    if (args['allow-missing'] && job.standIn && !existsSync(source(job.capture))) names.push(job.standIn);
    for (const name of names) {
      if (!existsSync(source(name))) continue;
      try {
        assertComplete(await readFile(source(name)));
      } catch (error) {
        problems.push(`${source(name)}: ${error.message}`);
        continue;
      }
      await mkdir(dirname(capturePath(job, name)), { recursive: true });
      await copyFile(source(name), capturePath(job, name));
      wanted.add(capturePath(job, name));
    }
  }
  for (const entry of await readdir(CAPTURES, { recursive: true, withFileTypes: true })) {
    const file = join(entry.parentPath, entry.name);
    if (entry.isFile() && !wanted.has(file)) await rm(file);
  }
}

/* --------------------------------------------------------------- rendering */

const px = (n) => `${Math.round(n * 1000) / 1000}px`;
const escapeHtml = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const lines = (list) => list.map((l) => `<span class="line">${escapeHtml(l)}</span>`).join('');

/** Where the capture sits, and how much of it shows. */
function place(job, capture) {
  const [width, height] = job.canvas;
  if (job.whole) {
    // The full screen, centred: height decides. crop.y may only trim the status bar.
    const cropY = job.crop?.y ?? 0;
    const pad = job.padTop ?? 0;
    const h = height - job.panelTop - job.margin;
    const scale = (h - pad) / (capture.height - cropY);
    const w = capture.width * scale;
    return { x: (width - w) / 2, top: job.panelTop, w, h, pad, scale, cropX: 0, cropY, corners: 'all' };
  }
  const inset = job.bleedSides ? 0 : job.margin;
  const panel = { x: inset, width: width - 2 * inset, top: job.panelTop, ...job.panel };
  const crop = { x: 0, y: 0, width: capture.width, ...job.crop };
  const pad = job.padTop ?? 0;
  const x = job.lang === 'ar' ? width - panel.x - panel.width : panel.x;
  const scale = panel.width / crop.width;
  // Bleeds off the bottom unless the crop says where to stop.
  const cropHeight = crop.height ?? job.height;
  const h = cropHeight ? cropHeight * scale + pad : height - panel.top;
  if (crop.y + (h - pad) / scale > capture.height + 0.5) {
    problems.push(`${job.out}: the crop runs ${Math.ceil(crop.y + (h - pad) / scale - capture.height)}px past the capture`);
  }
  // A field is the app's own flat ground, continued around a capture that is set
  // narrower than its panel (crop wider than the capture) or lower in it (padTop).
  if (!job.field && pad) problems.push(`${job.out}: padTop needs a field`);
  if (!job.field && (crop.x < 0 || crop.x + crop.width > capture.width)) {
    problems.push(`${job.out}: the crop is wider than the capture`);
  }
  return { x, top: panel.top, w: panel.width, h, pad, scale, cropX: crop.x, cropY: crop.y, corners: 'top' };
}

const dataUrl = (type, bytes) => `data:${type};base64,${bytes.toString('base64')}`;

async function fontFaces() {
  const faces = { 500: '500Medium/Tajawal_500Medium.ttf', 700: '700Bold/Tajawal_700Bold.ttf' };
  const css = await Promise.all(
    Object.entries(faces).map(async ([weight, file]) => {
      const bytes = await readFile(join(FONTS, file));
      return `@font-face { font-family: Tajawal; font-weight: ${weight}; src: url(${dataUrl('font/ttf', bytes)}); }`;
    }),
  );
  return css.join('\n');
}

function html(job, spot, capture, fonts) {
  const type = job.type[job.lang];
  const theme = layout.grounds[job.ground];
  const [hSize, hLeading, hTracking] = type.headline;
  const [sSize, sLeading] = type.support ?? [0, 1];
  const side = job.lang === 'ar' ? 'right' : 'left';
  const radius = spot.corners === 'all' ? px(job.radius) : `${px(job.radius)} ${px(job.radius)} 0 0`;
  const slots = {
    lang: job.lang,
    dir: job.lang === 'ar' ? 'rtl' : 'ltr',
    fonts,
    width: job.canvas[0],
    height: job.canvas[1],
    ground: colour(theme.ground),
    ink: colour(theme.ink),
    textBox: `${side}: ${px(job.margin)}; top: ${px(type.textTop ?? job.textTop)};`,
    headline: `font-size: ${px(hSize)}; line-height: ${hLeading}; letter-spacing: ${hTracking};`,
    support: `font-size: ${px(sSize)}; line-height: ${sLeading}; margin-top: ${px(type.gap ?? 0)}; color: ${colour(theme.support)};`,
    panel: `left: ${px(spot.x)}; top: ${px(spot.top)}; width: ${px(spot.w)}; height: ${px(spot.h)}; border-radius: ${radius};`,
    field: job.field ? `background: ${colour(job.field)};` : '',
    clip: `top: ${px(spot.pad)};`,
    image: `left: ${px(-spot.cropX * spot.scale)}; top: ${px(-spot.cropY * spot.scale)}; width: ${px(capture.width * spot.scale)};`,
    edge:
      theme.edge && job.edgeWidth
        ? `border: ${px(job.edgeWidth)} solid ${colour(theme.edge)};${spot.corners === 'top' ? ' border-bottom: 0;' : ''}${job.bleedSides ? ' border-inline: 0;' : ''}`
        : '',
    src: capture.url,
    headlineLines: lines(job.copy.headline),
    supportLines: lines(job.copy.support ?? []),
  };
  return template.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!(name in slots)) throw new Error(`template slot {{${name}}} has no value`);
    return slots[name];
  });
}

/** Text must fit, stay clear of the capture, and be set in Tajawal alone. */
async function checkText(page, cdp, job, spot) {
  const [width, height] = job.canvas;
  const boxes = await page.evaluate(() => {
    const rect = (el) => {
      const { left, right, top, bottom, width: w } = el.getBoundingClientRect();
      return { left, right, top, bottom, width: w, text: el.textContent };
    };
    return { block: rect(document.querySelector('#text')), lines: [...document.querySelectorAll('.line')].map(rect) };
  });
  const [left, top, right, bottom] = job.safe ?? [job.margin, 0, width - job.margin, height];
  for (const line of boxes.lines) {
    if (line.left < left - 0.5 || line.right > right + 0.5 || line.top < top || line.bottom > bottom) {
      problems.push(`${job.out}: "${line.text}" leaves the text area (${Math.round(line.left)} to ${Math.round(line.right)})`);
    }
    const beside = line.right <= spot.x || line.left >= spot.x + spot.w;
    if (!beside && line.bottom > spot.top) problems.push(`${job.out}: "${line.text}" runs into the capture`);
  }
  if (job.maxTextShare && boxes.block.bottom / height > job.maxTextShare) {
    problems.push(`${job.out}: text ends at ${((100 * boxes.block.bottom) / height).toFixed(1)}% of the height, limit ${100 * job.maxTextShare}%`);
  }
  const { root } = await cdp.send('DOM.getDocument');
  for (const selector of ['#headline', '#support']) {
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
    for (const font of fonts) {
      if (!font.familyName.startsWith('Tajawal') || !font.isCustomFont) {
        problems.push(`${job.out}: ${font.glyphCount} glyph(s) fell back to ${font.familyName}`);
      }
    }
  }
}

/* ----------------------------------------------------------------- output */

async function save(path, png, { width, height, alpha = false, altText, lang }) {
  const got = readHeader(png);
  if (got.width !== width || got.height !== height) {
    problems.push(`${path}: is ${got.width}x${got.height}, must be ${width}x${height}`);
  }
  if (got.alpha !== alpha) problems.push(`${path}: ${alpha ? 'must have' : 'must not have'} an alpha channel`);
  if (png.length > MAX_BYTES) problems.push(`${path}: ${png.length} bytes is over 8 MB`);
  if (altText) {
    if (altText.includes('TODO')) problems.push(`${path}: alt text is not written yet`);
    if (altText.length > MAX_ALT) problems.push(`${path}: alt text is ${altText.length} characters, limit ${MAX_ALT}`);
    alt[path] = { lang, alt: altText };
  }
  await mkdir(dirname(join(OUT, path)), { recursive: true });
  await writeFile(join(OUT, path), png);
  written.push({ path, width, height });
}

function loadPlaywright() {
  const dir = process.env.PLAYWRIGHT_DIR;
  if (!dir) {
    throw new Error('Set PLAYWRIGHT_DIR to a folder where "npm install playwright" was run. See README.md.');
  }
  return createRequire(pathToFileURL(join(resolve(dir), 'package.json')))('playwright');
}

async function render(browser, jobs) {
  const fonts = await fontFaces();
  for (const job of jobs) {
    const file = findCapture(job);
    if (!file) continue;
    const bytes = await readFile(file);
    const capture = { ...readHeader(bytes), url: dataUrl('image/png', bytes) };
    const spot = place(job, capture);
    const [width, height] = job.canvas;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.setContent(html(job, spot, capture, fonts));
    await page.evaluate(() => Promise.all([document.fonts.ready, document.querySelector('#capture').decode()]));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    await checkText(page, cdp, job, spot);
    const shot = encode(decode(await page.screenshot()), { alpha: false });
    await save(job.out, shot, { width, height, altText: job.copy.alt, lang: job.lang });
    await page.close();
  }
}

/** Tablet shots: the capture itself, pixel for pixel, with the alpha channel removed. */
async function copyPlain(jobs) {
  for (const job of jobs) {
    const file = findCapture(job);
    if (!file) continue;
    const image = decode(await readFile(file));
    if (image.width * 16 !== image.height * 9) {
      problems.push(`${job.out}: capture is ${image.width}x${image.height}, must be 9:16`);
    }
    if (image.width < 1080 || image.height > 3840) problems.push(`${job.out}: outside Google Play's tablet size range`);
    const { width, height } = image;
    await save(job.out, encode(image, { alpha: false }), { width, height, altText: job.alt, lang: job.lang });
  }
}

async function renderIcon(browser) {
  const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  const src = dataUrl('image/png', await readFile(ICON));
  await page.setContent(`<body style="margin:0"><img src="${src}" style="display:block;width:512px;height:512px">`);
  await page.evaluate(() => document.querySelector('img').decode());
  const png = encode(decode(await page.screenshot()), { alpha: true });
  if (png.length > 1024 * 1024) problems.push('icon-512.png: over 1 MB');
  await save('google-play/icon-512.png', png, { width: 512, height: 512, alpha: true, altText: copy.icon.en.alt, lang: 'en' });
  await page.close();
}

/** Contact strips at the size a store actually shows them. */
async function writeReview(browser, dir) {
  await mkdir(dir, { recursive: true });
  const thumb = 200;
  for (const store of ['app-store', 'google-play']) {
    for (const lang of LANGS) {
      const files = written.filter((w) => w.path.startsWith(`${store}/${lang}/`));
      const rows = Map.groupBy(files, (w) => dirname(w.path));
      let body = '';
      for (const [folder, items] of rows) {
        const images = await Promise.all(
          items.map(async (item) => {
            const width = item.width > item.height ? 512 : thumb;
            const src = dataUrl('image/png', await readFile(join(OUT, item.path)));
            return `<img src="${src}" style="width:${width}px;height:auto;border-radius:12px">`;
          }),
        );
        body += `<p>${folder}</p><div>${images.join('')}</div>`;
      }
      const page = await browser.newPage({ viewport: { width: 1560, height: 400 }, deviceScaleFactor: 2 });
      await page.setContent(`<html dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><style>
        body{margin:24px;background:#fff;font:14px sans-serif} p{margin:20px 0 8px;direction:ltr} div{display:flex;gap:12px}
      </style>${body}`);
      await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
      await page.screenshot({ path: join(dir, `${store}-${lang}.png`), fullPage: true });
      await page.close();
    }
  }
}

/* -------------------------------------------------------------------- main */

const matches = (job) => job.out.includes(args.only);
const composed = composedJobs();
const plain = plainJobs();

if (args.import) await importCaptures(resolve(args.import), [...composed, ...plain]);
if (!args.only) await rm(OUT, { recursive: true, force: true });

const browser = await loadPlaywright().chromium.launch({ args: ['--force-color-profile=srgb', '--font-render-hinting=none'] });
try {
  await render(browser, composed.filter(matches));
  await copyPlain(plain.filter(matches));
  if ('google-play/icon-512.png'.includes(args.only)) await renderIcon(browser);
  if (args.review) await writeReview(browser, resolve(args.review));
} finally {
  await browser.close();
}
if (!args.only) await writeFile(join(HERE, 'alt-text.json'), `${JSON.stringify(alt, null, 2)}\n`);

for (const warning of warnings) console.warn(`warning  ${warning}`);
for (const problem of problems) console.error(`FAILED   ${problem}`);
console.log(`${written.length} images written, ${problems.length} problem(s), ${warnings.length} warning(s)`);
process.exitCode = problems.length ? 1 : 0;
