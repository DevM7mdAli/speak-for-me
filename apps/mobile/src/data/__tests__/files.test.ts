import { persistPhoto, writeBackupFile } from '../files';
import { parseBackup } from '../phraseBackup';

const mockWrite = jest.fn();
const mockCopy = jest.fn();

jest.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache', document: 'document' },
  File: class {
    uri: string;
    exists = false;
    write = mockWrite;
    copy = mockCopy;
    create = jest.fn();
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
  },
}));

/** Runs `start` with a file operation that has not finished yet. */
async function settlesOnlyAfter(operation: jest.Mock, start: () => Promise<string>) {
  let finish: () => void = () => {};
  operation.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  const settled = jest.fn();
  const result = start().then((uri) => {
    settled();
    return uri;
  });
  await new Promise<void>((resolve) => setImmediate(resolve));
  expect(operation).toHaveBeenCalledTimes(1);
  expect(settled).not.toHaveBeenCalled();
  finish();
  return result;
}

beforeEach(() => jest.clearAllMocks());

/**
 * A backup shared before it is written is an empty file, found only when the
 * phrases are already gone. A photo that never arrived is a broken tile.
 */
describe('file writes are finished before anyone relies on them', () => {
  it('hands over the backup only once it is written', async () => {
    const uri = await settlesOnlyAfter(mockWrite, () => writeBackupFile([]));
    expect(uri).toBe('cache/speak-for-me-phrases.json');
    expect(parseBackup(mockWrite.mock.calls[0][0]).phrases).toEqual([]);
  });

  it('hands over the photo only once it is copied', async () => {
    const uri = await settlesOnlyAfter(mockCopy, () => persistPhoto('picked.jpg'));
    expect(uri).toBe('document/phrase-photo-id.jpg');
  });

  it('reports a failure to the caller, which shows it to the caregiver', async () => {
    mockWrite.mockRejectedValueOnce(new Error('disk full'));
    await expect(writeBackupFile([])).rejects.toThrow('disk full');
    mockCopy.mockRejectedValueOnce(new Error('cache evicted'));
    await expect(persistPhoto('picked.jpg')).rejects.toThrow('cache evicted');
  });
});
