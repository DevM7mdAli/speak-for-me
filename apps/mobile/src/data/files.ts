import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';

import { buildBackup } from './phraseBackup';
import type { Phrase } from './models';

/**
 * The two places the app writes a file. `File.write()` and `File.copy()` are
 * asynchronous, and neither the compiler nor the linter notices a missing
 * `await`. These return the uri only once the file is complete, so a caller
 * cannot share a half-written backup or save a phrase whose photo never
 * arrived, and a failure reaches the caller's own error message.
 */

/** Copies a picked photo out of the picker's cache, into permanent storage. */
export async function persistPhoto(pickedUri: string): Promise<string> {
  const destination = new File(Paths.document, `phrase-photo-${randomUUID()}.jpg`);
  await new File(pickedUri).copy(destination);
  return destination.uri;
}

/** Writes the backup a caregiver is about to share. */
export async function writeBackupFile(phrases: Phrase[]): Promise<string> {
  const file = new File(Paths.cache, 'speak-for-me-phrases.json');
  if (file.exists) file.delete();
  file.create();
  await file.write(buildBackup(phrases));
  return file.uri;
}
