/* global __dirname, it, expect */
import fs from 'fs';
import path from 'path';

/**
 * On the "show this to a caregiver" screen the phrase is the only channel
 * left. With a minimum height of 100% its container outgrew the space that
 * remained, and on iPhone the phrase was centred out of sight.
 */
it('centres the phrase in the space that is left, not in a full-height one', () => {
  const source = fs.readFileSync(path.join(__dirname, '../SpeechFeedbackOverlay.tsx'), 'utf8');
  const container = source.match(/contentContainerClassName="([^"]+)"/)[1].split(' ');
  expect(container).toContain('grow');
  expect(container).not.toContain('min-h-full');
});
