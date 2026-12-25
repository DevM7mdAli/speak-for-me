/* global __dirname, describe, it, expect */
import fs from 'fs';
import path from 'path';

import app from '../../app.json';

const root = path.join(__dirname, '..', '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

/**
 * The app saves its own layout direction. expo-localization's `supportsRTL`
 * rewrites that choice from the phone's language on every launch, so an
 * English iPhone could never show the Arabic layout and asked for a restart
 * forever. Nothing may bring the flag back.
 */
describe('layout direction belongs to the app', () => {
  it('is not overridden by app.json', () => {
    expect(JSON.stringify(app)).not.toMatch(/(supports|forces)RTL/);
  });

  it('is not overridden by the committed native projects', () => {
    expect(read('ios/SpeakForMe/Info.plist')).not.toMatch(/(supports|forces)RTL/);
    expect(read('android/app/src/main/res/values/strings.xml')).not.toMatch(/(supports|forces)RTL/);
  });
});

/**
 * With the flag gone, iOS decides the first launch from the languages the
 * app declares. Without a declared Arabic, a new Arabic user would open the
 * app to a restart notice.
 */
describe('both languages are declared to the system', () => {
  it('in app.json, with matching keys', () => {
    expect(Object.keys(app.expo.locales).sort()).toEqual(['ar', 'en']);
    const [en, ar] = ['en', 'ar'].map((l) => JSON.parse(read(`locales/${l}.json`)));
    expect(Object.keys(ar.ios)).toEqual(Object.keys(en.ios));
    expect(Object.keys(ar.android)).toEqual(Object.keys(en.android));
  });

  it('in the committed native projects', () => {
    for (const locale of ['en', 'ar']) {
      expect(read(`ios/SpeakForMe/Supporting/${locale}.lproj/InfoPlist.strings`)).toContain(
        'CFBundleDisplayName',
      );
      expect(read(`android/app/src/main/res/values-b+${locale}/strings.xml`)).toContain('app_name');
    }
  });
});
