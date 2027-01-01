/* global __dirname, it, expect */
import fs from 'fs';
import path from 'path';

const app = path.join(__dirname, '..', '..');

/** A single-line field on iOS loses letters typed right after the first one. */
it('keeps the phrase fields multi-line', () => {
  const source = fs.readFileSync(path.join(app, 'src/app/settings/edit-phrase.tsx'), 'utf8');
  const fields = source.match(/<TextInput[\s\S]*?\/>/g);
  expect(fields).toHaveLength(2);
  for (const field of fields) {
    expect(field).toMatch(/^\s+multiline$/m);
    expect(field).toContain('submitBehavior="blurAndSubmit"');
  }
});
