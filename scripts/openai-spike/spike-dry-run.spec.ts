import { createHash } from 'node:crypto';
import { mkdtemp, readdir, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { OPENAI_ENV } from '../../src/libs/config';
import { inspectInputImage } from '../../src/libs/image/image-inspection';
import { readOpenAISettings } from '../../src/libs/openai/openai-config';
import {
  PROMPT_INSTRUCTIONS,
  PROMPT_TEMPLATE_VERSION,
} from '../../src/libs/openai/prompt-contract';
import { makeInputImages } from '../../test/helpers/test-images';
import { renderDryRun, runDryRun } from './spike-dry-run';
import * as spikeEnv from './spike-env';
import type { LoadedSample, ManualPrompt } from './spike.types';

const exactText = 'Rose Eau de Parfum\n20% chegirma';

async function sample(): Promise<LoadedSample> {
  const { product, inspiration } = await makeInputImages();
  return {
    samplePath: '/samples/pink.json',
    seller: {
      productName: 'Rose Eau de Parfum',
      exactText,
      creativeInstructions: 'Mirror concept',
      posterLanguage: 'uz',
    },
    product: {
      path: '/img/product.png',
      input: product,
      inspection: await inspectInputImage(product.bytes),
    },
    inspiration: {
      path: '/img/inspiration.jpg',
      input: inspiration,
      inspection: await inspectInputImage(inspiration.bytes),
    },
  };
}

const env = {
  OPENAI_PROMPT_MODEL: 'gpt-6-luna',
  OPENAI_IMAGE_MODEL: 'gpt-image-2.5-sunburst',
  OPENAI_IMAGE_SIZE: '1024x1280',
  OPENAI_IMAGE_QUALITY: 'high',
};

describe('renderDryRun', () => {
  it('describes the planned calls without touching the key or a client', async () => {
    const text = renderDryRun({
      sample: await sample(),
      settingsResult: readOpenAISettings(env),
      runFolder: '/runs/20261004T100000Z-dry',
      label: 'dry',
    });
    expect(text).toContain('DRY RUN');
    expect(text).toContain('OpenAI client: not constructed');
    expect(text).toContain('OPENAI_API_KEY: not read');
    expect(text).toContain('gpt-6-luna');
    expect(text).toContain('gpt-image-2.5-sunburst');
    expect(text).toContain('size=1024x1280');
    expect(text).toContain('quality=high');
    expect(text).toContain('retries=0');
    expect(text).toContain(PROMPT_TEMPLATE_VERSION);
    expect(text).toContain('prompt calls=1, image calls=1');
    expect(text.indexOf('1. product')).toBeLessThan(
      text.indexOf('2. inspiration'),
    );
    expect(text).toContain('Product name: Rose Eau de Parfum');
    expect(text).toContain(`<<<EXACT_COPY\n${exactText}\nEXACT_COPY>>>`);
    expect(text).toContain('Ledger: not read or written');
    expect(text).toContain(PROMPT_INSTRUCTIONS);
    expect(text).not.toContain('Manual prompt');
  });

  it('reports missing settings by name', async () => {
    const text = renderDryRun({
      sample: await sample(),
      settingsResult: readOpenAISettings({}),
      runFolder: '/runs/x',
      label: 'dry',
    });
    expect(text).toContain('NOT READY');
    expect(text).toContain('OPENAI_PROMPT_MODEL');
  });
});

const manualText =
  'Owner playground prompt.\nKeep "Rose Eau de Parfum" exact.\n';

const manualPrompt: ManualPrompt = {
  sourcePath: '/owner/playground.txt',
  text: manualText,
  length: manualText.length,
  sha256: createHash('sha256').update(manualText, 'utf8').digest('hex'),
};

describe('renderDryRun with a manual prompt', () => {
  it('plans one image call with the verbatim prompt instead of the prompt call', async () => {
    const text = renderDryRun({
      sample: await sample(),
      settingsResult: readOpenAISettings(env),
      runFolder: '/runs/20261004T100000Z-manual',
      label: 'manual',
      manualPrompt,
    });
    expect(text).toContain('OpenAI client: not constructed');
    expect(text).toContain('OPENAI_API_KEY: not read');
    expect(text).toContain('Mode: manual prompt (image call only)');
    expect(text).toContain('prompt calls=0, image calls=1');
    expect(text).not.toContain('Prompt call: responses.create');
    expect(text).toContain(
      'Image call: images.edit model=gpt-image-2.5-sunburst image=[product, inspiration] size=1024x1280 quality=high n=1 background=opaque output_format=png',
    );
    expect(text).toContain('retries=0');
    expect(text).toContain(
      `length=${manualText.length} (limit 32000) sha256=${manualPrompt.sha256}`,
    );
    expect(text).toContain('no copy section appended');
    expect(text).toContain(manualText);
    expect(text).not.toContain(PROMPT_INSTRUCTIONS);
    expect(text).not.toContain('<<<EXACT_COPY');
    expect(text).not.toContain('Seller brief');
    expect(text).toContain('Ledger: not read or written');
  });
});

async function exists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    () => false,
  );
}

describe('runDryRun', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['auto', null],
    ['manual', manualPrompt],
  ])(
    '%s: reads only non-secret settings, makes no request and creates no files',
    async (_mode, manual) => {
      const dir = await mkdtemp(join(tmpdir(), 'spike-dry-'));
      const envFile = join(dir, '.env');
      await writeFile(
        envFile,
        [
          'OPENAI_API_KEY=sk-dry-run-must-not-read',
          'OPENAI_PROMPT_MODEL=gpt-6-luna',
          'OPENAI_IMAGE_MODEL=gpt-image-2.5-sunburst',
        ].join('\n'),
      );
      const readEnv = jest.spyOn(spikeEnv, 'readEnvFile');
      const fetchSpy = jest.spyOn(globalThis, 'fetch');
      const outDir = join(dir, 'runs');

      const result = runDryRun(
        { envFile, outDir, label: 'dry' },
        await sample(),
        manual,
      );

      expect(result.exitCode).toBe(0);
      expect(readEnv).toHaveBeenCalledTimes(1);
      expect(readEnv.mock.calls[0][1]).not.toContain(OPENAI_ENV.API_KEY);
      expect(result.text).not.toContain('sk-dry-run-must-not-read');
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(await exists(outDir)).toBe(false);
      expect(await readdir(dir)).toEqual(['.env']);
    },
  );

  it('exits 1 when the non-secret settings are incomplete', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'spike-dry-'));
    const result = runDryRun(
      {
        envFile: join(dir, 'missing.env'),
        outDir: join(dir, 'runs'),
        label: 'dry',
      },
      await sample(),
      manualPrompt,
    );
    expect(result.exitCode).toBe(1);
    expect(result.text).toContain('NOT READY');
  });
});
