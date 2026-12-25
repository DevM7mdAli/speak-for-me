// Expo config plugin: make Android break lines the way React Native measured them.
//
// From Android 15 (target SDK 35) a TextView decides where to wrap using the
// drawn outline of the glyphs. React Native measures with advance widths, so a
// label sized to fit its text can be a pixel too narrow by the TextView's
// reckoning. The last word then wraps onto a second line that has no height:
// «الهواء كثير» ("Too much air") was shown as «الهواء» ("The air"). Arabic letters
// overhang their advance far more often than Latin ones, so it hit Arabic.
//
// This points the app theme at a TextView style with useBoundsForWidth off,
// which covers every Text in the app. Older Android versions ignore it.

const { withAndroidStyles } = require('expo/config-plugins');

const STYLE = 'SpeakForMe.TextView';

/** Pure transform of the parsed styles.xml. Idempotent. */
function useAdvanceWidthLineBreaking(xml) {
  const styles = xml.resources?.style ?? [];
  const appTheme = styles.find((style) => style.$.name === 'AppTheme');
  if (!appTheme) {
    throw new Error(
      'plugins/withAndroidTextBounds.js: AppTheme is missing from styles.xml. The Expo template has ' +
        'changed; update the plugin, otherwise Arabic labels lose words on Android 15 and later.'
    );
  }

  appTheme.item = [
    ...(appTheme.item ?? []).filter((item) => item.$.name !== 'android:textViewStyle'),
    { $: { name: 'android:textViewStyle' }, _: `@style/${STYLE}` },
  ];
  xml.resources.style = [
    ...styles.filter((style) => style.$.name !== STYLE),
    {
      $: { name: STYLE, parent: 'Widget.AppCompat.TextView' },
      item: [{ $: { name: 'android:useBoundsForWidth', 'tools:targetApi': '35' }, _: 'false' }],
    },
  ];
  xml.resources.$ = { ...xml.resources.$, 'xmlns:tools': 'http://schemas.android.com/tools' };
  return xml;
}

/** @type {import('expo/config-plugins').ConfigPlugin} */
function withAndroidTextBounds(config) {
  return withAndroidStyles(config, (config) => {
    config.modResults = useAdvanceWidthLineBreaking(config.modResults);
    return config;
  });
}

module.exports = withAndroidTextBounds;
module.exports.useAdvanceWidthLineBreaking = useAdvanceWidthLineBreaking;
