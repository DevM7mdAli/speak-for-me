// A new Arabic user must see the nurse button first, not a restart notice.
// These tests pin the native code that sets the direction before React Native
// starts, and the React Native storage names it relies on.

const fs = require('fs');
const path = require('path');
const { setFirstLaunchDirection } = require('../withAndroidFirstLaunchDirection');

const template = 'override fun onCreate() {\n    super.onCreate()\n    loadReactNative(this)\n  }\n';
const NAMES = ['com.facebook.react.modules.i18nmanager.I18nUtil', 'RCTI18nUtil_forceRTL'];

const expectSet = (source) => {
  const saved = source.indexOf('.putBoolean("RCTI18nUtil_forceRTL", true)');
  expect(saved).toBeGreaterThan(source.indexOf('!direction.contains("RCTI18nUtil_forceRTL")'));
  expect(source.lastIndexOf('loadReactNative(this)')).toBeGreaterThan(saved);
  expect(source.match(/putBoolean/g)).toHaveLength(1);
};

describe('setFirstLaunchDirection', () => {
  it('saves the direction before React Native loads, only when none is saved', () => {
    expectSet(setFirstLaunchDirection(template));
  });

  it('is idempotent', () => {
    expectSet(setFirstLaunchDirection(setFirstLaunchDirection(template)));
  });

  it('refuses to guess when the template changes', () => {
    expect(() => setFirstLaunchDirection('class MainApplication')).toThrow(/loadReactNative/);
  });

  it('uses the names React Native reads', () => {
    const file = 'ReactAndroid/src/main/java/com/facebook/react/modules/i18nmanager/I18nUtil.kt';
    const source = fs.readFileSync(path.join(path.dirname(require.resolve('react-native/package.json')), file), 'utf8');
    for (const name of NAMES) expect(source).toContain(`"${name}"`);
  });

  it('is present in the committed android project (run `npx expo prebuild --platform android` if not)', () => {
    const file = 'android/app/src/main/java/com/devm7mdali/speakforme/MainApplication.kt';
    expectSet(fs.readFileSync(path.join(__dirname, '..', '..', file), 'utf8'));
  });
});
