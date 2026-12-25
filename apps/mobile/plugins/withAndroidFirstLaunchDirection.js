// Expo config plugin: open right-to-left the first time, on an Arabic phone.
//
// The layout direction has to be known before React Native starts. iOS takes it
// from the phone's language. React Native 0.86 on Android means to, but reads
// Locale.getAvailableLocales()[0], the first language Android knows rather than
// the one in use, so it never sees Arabic. Every new Arabic user would then meet
// "Close and reopen the app" before the nurse button.
//
// This saves the direction once, before React Native loads and only while
// nothing is saved. From then on the language chosen in the app decides.

const { withMainApplication } = require('expo/config-plugins');

const ANCHOR = '    loadReactNative(this)\n';
const MARKER = '// speak-for-me: first launch direction';
const SNIPPET = `    ${MARKER}
    val direction = getSharedPreferences("com.facebook.react.modules.i18nmanager.I18nUtil", MODE_PRIVATE)
    if (!direction.contains("RCTI18nUtil_forceRTL") && resources.configuration.locales[0].language == "ar") {
      direction.edit().putBoolean("RCTI18nUtil_forceRTL", true).commit()
    }
`;

/** Pure transform of MainApplication.kt. Idempotent. */
function setFirstLaunchDirection(source) {
  if (source.includes(MARKER)) return source;
  if (source.split(ANCHOR).length !== 2) {
    throw new Error(
      'plugins/withAndroidFirstLaunchDirection.js: loadReactNative(this) not found in MainApplication.kt. ' +
        'The Expo template has changed; update the plugin, otherwise the first launch on an Arabic ' +
        'phone asks for a restart.'
    );
  }
  return source.replace(ANCHOR, SNIPPET + ANCHOR);
}

/** @type {import('expo/config-plugins').ConfigPlugin} */
function withAndroidFirstLaunchDirection(config) {
  return withMainApplication(config, (config) => {
    config.modResults.contents = setFirstLaunchDirection(config.modResults.contents);
    return config;
  });
}

module.exports = withAndroidFirstLaunchDirection;
module.exports.setFirstLaunchDirection = setFirstLaunchDirection;
