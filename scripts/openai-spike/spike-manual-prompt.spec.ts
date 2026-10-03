import { createHash } from 'node:crypto';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { OPENAI } from '../../src/libs/config';
import { loadManualPrompt } from './spike-manual-prompt';
import { SpikeInputError } from './spike-sample';

async function promptFile(content: string | Buffer): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'spike-manual-'));
  const path = join(dir, 'owner-prompt.txt');
  await writeFile(path, content);
  return path;
}

const sha256 = (text: string): string =>
  createHash('sha256').update(text, 'utf8').digest('hex');

describe('loadManualPrompt', () => {
  it('keeps the text verbatim, including whitespace and non-ASCII', async () => {
    const text =
      '  Image 1 is the product.\r\nImage 2: mirror concept.\n\n"Rose Eau de Parfum" — 20% chegirma\n';
    const path = await promptFile(text);
    const prompt = await loadManualPrompt(path);
    expect(prompt).toEqual({
      sourcePath: path,
      text,
      length: text.length,
      sha256: sha256(text),
    });
  });

  it('accepts a prompt exactly at the image-edit limit', async () => {
    const text = 'a'.repeat(OPENAI.IMAGE_PROMPT_MAX_CHARS);
    const prompt = await loadManualPrompt(await promptFile(text));
    expect(prompt.length).toBe(32_000);
  });

  it('drops a leading UTF-8 byte-order mark, which is encoding, not prompt text', async () => {
    const path = await promptFile(
      Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('Hello')]),
    );
    expect((await loadManualPrompt(path)).text).toBe('Hello');
  });

  it.each([
    ['an empty file', '', /empty/],
    ['a whitespace-only file', ' \n\t\r\n ', /empty/],
    [
      'a prompt over the limit',
      'a'.repeat(OPENAI.IMAGE_PROMPT_MAX_CHARS + 1),
      /32001 characters; the image-edit limit is 32000/,
    ],
    ['invalid UTF-8', Buffer.from([0x48, 0xff, 0xfe, 0x49]), /UTF-8/],
  ])('rejects %s', async (_name, content, message) => {
    const path = await promptFile(content);
    await expect(loadManualPrompt(path)).rejects.toThrow(SpikeInputError);
    await expect(loadManualPrompt(path)).rejects.toThrow(message);
  });

  it('rejects a missing file without echoing its contents', async () => {
    const missing = join(tmpdir(), 'spike-manual-missing', 'nope.txt');
    await expect(loadManualPrompt(missing)).rejects.toThrow(
      `Cannot read the manual prompt file at ${missing}.`,
    );
  });
});
