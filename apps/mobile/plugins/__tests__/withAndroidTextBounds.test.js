// A phrase tile must never drop a word. These tests pin the style that keeps
// Android's line breaking in step with React Native's measuring, and prove the
// committed android project carries it.

const path = require('path');
const { XML } = require('expo/config-plugins');
const { useAdvanceWidthLineBreaking } = require('../withAndroidTextBounds');

const template = () => ({
  resources: {
    $: {},
    style: [{ $: { name: 'AppTheme', parent: 'Theme.AppCompat' }, item: [{ $: { name: 'colorPrimary' }, _: '#fff' }] }],
  },
});

const expectFixed = (xml) => {
  const style = (name) => xml.resources.style.filter((entry) => entry.$.name === name);
  const linked = style('AppTheme')[0].item.filter((item) => item.$.name === 'android:textViewStyle');
  expect(linked.map((item) => item._)).toEqual(['@style/SpeakForMe.TextView']);
  expect(style('SpeakForMe.TextView')).toHaveLength(1);
  expect(style('SpeakForMe.TextView')[0].item[0]).toMatchObject({
    $: { name: 'android:useBoundsForWidth' },
    _: 'false',
  });
};

describe('useAdvanceWidthLineBreaking', () => {
  it('turns off outline-based wrapping for every TextView in the app theme', () => {
    const xml = useAdvanceWidthLineBreaking(template());
    expectFixed(xml);
    expect(xml.resources.style[0].item[0]._).toBe('#fff');
  });

  it('is idempotent', () => {
    expectFixed(useAdvanceWidthLineBreaking(useAdvanceWidthLineBreaking(template())));
  });

  it('refuses to guess when the theme is missing', () => {
    expect(() => useAdvanceWidthLineBreaking({ resources: { style: [] } })).toThrow(/AppTheme is missing/);
  });

  it('is present in the committed android project (run `npx expo prebuild --platform android` if not)', async () => {
    const file = path.join(__dirname, '..', '..', 'android/app/src/main/res/values/styles.xml');
    expectFixed(await XML.readXMLAsync({ path: file }));
  });
});
