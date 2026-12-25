/* global __dirname, it, expect */
import fs from 'fs';
import path from 'path';

import seed from '../seed/phrases.en-ar.json';

/**
 * The website lists every phrase the app ships with. It keeps its own copy so
 * it does not depend on the app, and this is what stops the copy going stale.
 */
it('the website shows exactly the phrases the app ships with', () => {
  const file = path.join(__dirname, '../../../../../libs/content/src/phrases.json');
  const site = JSON.parse(fs.readFileSync(file, 'utf8'));

  const shipped = [...seed.categories]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(({ id, en, ar }) => ({
      id,
      en,
      ar,
      phrases: seed.phrases.filter((p) => p.category === id).map((p) => ({ en: p.en, ar: p.ar })),
    }))
    .filter((category) => category.phrases.length > 0);

  expect(site).toEqual(shipped);
});
