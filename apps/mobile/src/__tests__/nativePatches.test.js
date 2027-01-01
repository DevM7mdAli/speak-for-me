/* global __dirname, describe, it, expect */
import fs from 'fs';
import path from 'path';

const app = path.join(__dirname, '..', '..');

/**
 * Without the patch, Android speech stays off until the app is restarted
 * once the engine has failed or been updated. expo-speech ships compiled,
 * so the patch does nothing unless it is also built from source.
 */
describe('the expo-speech patch', () => {
  it('is applied to the installed package', () => {
    const source = fs.readFileSync(
      path.join(
        path.dirname(require.resolve('expo-speech/package.json')),
        'android/src/main/java/expo/modules/speech/SpeechModule.kt',
      ),
      'utf8',
    );
    expect(source).toContain('private fun connect()');
    expect(source).toContain('say(utterance.copy(isRetry = true))');
    expect(source).not.toContain('by lazy');
  });

  it('is compiled into the Android app', () => {
    const { expo } = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8'));
    expect(expo.autolinking.android.buildFromSource).toContain('expo-speech');
  });
});
