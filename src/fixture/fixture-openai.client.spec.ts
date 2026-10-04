import { makeInputImages } from '../../test/helpers/test-images';
import { fixtureMarker } from '../libs/fixture/fixture-scenario';
import { OpenAICallError } from '../libs/openai/errors/openai-call.error';
import { assembleFinalPrompt } from '../libs/openai/prompt-contract';
import type { PreparePromptParams } from '../libs/types/openai.types';
import { OpenAIService } from '../openai/openai.service';
import { FixtureOpenAIClient } from './fixture-openai.client';
import { fixtureOpenAIConfig } from './fixture.runtime';

describe('FixtureOpenAIClient inside the real OpenAIService', () => {
  const service = new OpenAIService(
    fixtureOpenAIConfig(),
    new FixtureOpenAIClient({ promptMs: 0, imageMs: 0, timeoutMs: 0 }),
  );

  async function params(
    creativeInstructions: string,
  ): Promise<PreparePromptParams> {
    const { product, inspiration } = await makeInputImages();
    return {
      productImage: product,
      inspirationImage: inspiration,
      seller: {
        productName: 'Rose',
        creativeInstructions,
        posterLanguage: 'uz',
        exactText: 'Sale',
      },
    };
  }

  it('returns a validated fixture prompt and a labeled 1024×1280 PNG', async () => {
    const input = await params('Pink scene');
    const prompt = await service.preparePrompt(input);
    expect(prompt.prepared.generationPrompt).toMatch(/^FIXTURE PROMPT/);
    expect(prompt.requestId).toMatch(/^fixture_req_/);
    expect(prompt.usage).toBeNull();
    const finalPrompt = assembleFinalPrompt(
      prompt.prepared.generationPrompt,
      'Sale',
      'uz',
    );
    const image = await service.generateImage({
      productImage: input.productImage,
      inspirationImage: input.inspirationImage,
      finalPrompt,
    });
    expect(image).toMatchObject({
      matchesRequestedSize: true,
      matchesRequestedFormat: true,
      model: 'fixture-image-model',
      image: { format: 'png', width: 1024, height: 1280 },
    });
  });

  it.each([
    ['refused', 'prompt', 'refused'],
    ['billing', 'image', 'billing_or_quota'],
    ['timeout', 'image', 'timeout'],
  ] as const)(
    'maps the %s scenario through the real error mapping',
    async (scenario, stage, kind) => {
      const input = await params(`Scene ${fixtureMarker(scenario)}`);
      const run = async () => {
        const prompt = await service.preparePrompt(input);
        return service.generateImage({
          productImage: input.productImage,
          inspirationImage: input.inspirationImage,
          finalPrompt: prompt.prepared.generationPrompt,
        });
      };
      const error = await run().catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(OpenAICallError);
      expect(error).toMatchObject({ stage, kind });
    },
  );

  it('honours the slow scenario delay', async () => {
    const slow = new OpenAIService(
      fixtureOpenAIConfig(),
      new FixtureOpenAIClient({ promptMs: 5, imageMs: 5, timeoutMs: 0 }),
    );
    const startedAt = Date.now();
    await slow.preparePrompt(await params(`Scene ${fixtureMarker('slow')}`));
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(25);
  });
});
