import { inspectInputImage } from '../../src/libs/image/image-inspection';
import { readOpenAISettings } from '../../src/libs/openai/openai-config';
import { PROMPT_TEMPLATE_VERSION } from '../../src/libs/openai/prompt-contract';
import { makeInputImages } from '../../test/helpers/test-images';
import { renderDryRun } from './spike-dry-run';
import type { LoadedSample } from './spike.types';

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
