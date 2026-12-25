/* global __dirname, it, expect */
import fs from 'fs';
import path from 'path';

import { PRIVACY_POLICY_URL } from '../links';

const repo = path.join(__dirname, '../../../../..');
const read = (file) => fs.readFileSync(path.join(repo, file), 'utf8');

/** The link is only worth having while the website still serves that page. */
it('points at the privacy page the website publishes', () => {
  const site = read('apps/web/app/site.ts').match(/https:\/\/[a-z.]+/)[0];
  expect(PRIVACY_POLICY_URL).toBe(`${site}/legal/privacy/`);
  expect(read('libs/content/src/legal.ts')).toContain("slug: 'privacy'");
});
