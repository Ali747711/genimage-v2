import { randomUUID } from 'node:crypto';

import { APIConnectionTimeoutError, APIError } from 'openai';
import type {
  ImageEditParamsNonStreaming,
  ImagesResponse,
} from 'openai/resources/images';
import type {
  Response as OpenAIResponse,
  ResponseCreateParamsNonStreaming,
} from 'openai/resources/responses/responses';

import { FIXTURE } from '../libs/config';
import { renderFixtureImage } from '../libs/fixture/fixture-image';
import {
  fixtureMarker,
  type FixtureScenario,
  parseFixtureScenario,
} from '../libs/fixture/fixture-scenario';
import { parseImageSize } from '../libs/openai/openai-config';
import type { OpenAIClientLike } from '../libs/types/openai.types';

/**
 * Labeled fake of the two OpenAI calls for fixture mode. It is injected into the real
 * OpenAIService, so prompt validation, final-prompt assembly and output decoding still run.
 * No SDK client is constructed and nothing leaves the process.
 */

export interface FixtureDelays {
  readonly promptMs: number;
  readonly imageMs: number;
  readonly timeoutMs: number;
}

export const DEFAULT_FIXTURE_DELAYS: FixtureDelays = {
  promptMs: FIXTURE.PROMPT_DELAY_MS,
  imageMs: FIXTURE.IMAGE_DELAY_MS,
  timeoutMs: FIXTURE.TIMEOUT_DELAY_MS,
};

/** The single SDK method shape OpenAIService uses: `create(...).withResponse()`. */
interface FakeCall<T> {
  withResponse(): Promise<{ data: T; request_id: string; response: Response }>;
}

function fakeCall<T>(produce: () => Promise<T>): FakeCall<T> {
  return {
    withResponse: async () => ({
      data: await produce(),
      request_id: `fixture_req_${randomUUID()}`,
      response: new Response(null, { status: 200 }),
    }),
  };
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function contentParts(item: unknown): unknown[] {
  return isRecord(item) && Array.isArray(item.content)
    ? (item.content as unknown[])
    : [];
}

function inputText(part: unknown): string[] {
  return isRecord(part) &&
    part.type === 'input_text' &&
    typeof part.text === 'string'
    ? [part.text]
    : [];
}

/** All text parts of the prompt request (the seller brief carries the scenario marker). */
function inputTexts(body: ResponseCreateParamsNonStreaming): string {
  const items: unknown[] = Array.isArray(body.input) ? body.input : [];
  return items.flatMap(contentParts).flatMap(inputText).join('\n');
}

function responseBody(content: Record<string, unknown>[]): OpenAIResponse {
  // Only the fields OpenAIService and readPreparedPrompt read are meaningful.
  return {
    id: `resp_fixture_${randomUUID()}`,
    object: 'response',
    created_at: Math.floor(Date.now() / 1000),
    model: FIXTURE.PROMPT_MODEL,
    status: 'completed',
    error: null,
    incomplete_details: null,
    output: [
      {
        id: 'msg_fixture',
        type: 'message',
        role: 'assistant',
        status: 'completed',
        content,
      },
    ],
    usage: null,
  } as unknown as OpenAIResponse;
}

function preparedPromptJson(scenario: FixtureScenario | null): string {
  const scenarioLine = scenario
    ? `\nFixture scenario: ${fixtureMarker(scenario)}`
    : '';
  return JSON.stringify({
    generationPrompt:
      'FIXTURE PROMPT — written by the local fixture client, not by an OpenAI model. ' +
      'Create a complete 4:5 vertical Instagram advertisement for the product in image 1 (product reference), ' +
      'adapting the composition and lighting of image 2 (inspiration reference). Keep the product shape, ' +
      'colours and label layout. No branding from image 2.' +
      scenarioLine,
    conceptSummary:
      'Fixture concept: no model was called; this text only tests the app flow.',
    warnings: [
      'Fixture mode: the result is a labeled local test image, not an OpenAI generation.',
    ],
  });
}

async function imageBytes(
  body: ImageEditParamsNonStreaming,
): Promise<Buffer[]> {
  const files = Array.isArray(body.image) ? body.image : [body.image];
  const blobs = files.filter((file): file is Blob => file instanceof Blob);
  return Promise.all(
    blobs.map(async (blob) => Buffer.from(await blob.arrayBuffer())),
  );
}

export class FixtureOpenAIClient implements OpenAIClientLike {
  readonly responses: OpenAIClientLike['responses'];
  readonly images: OpenAIClientLike['images'];

  constructor(private readonly delays: FixtureDelays = DEFAULT_FIXTURE_DELAYS) {
    const create = (body: ResponseCreateParamsNonStreaming) =>
      fakeCall(() => this.preparePrompt(body));
    const edit = (body: ImageEditParamsNonStreaming) =>
      fakeCall(() => this.generateImage(body));
    // The SDK methods are overloaded APIPromise factories; the service uses only withResponse().
    this.responses = {
      create: create as unknown as OpenAIClientLike['responses']['create'],
    };
    this.images = {
      edit: edit as unknown as OpenAIClientLike['images']['edit'],
    };
  }

  private async preparePrompt(
    body: ResponseCreateParamsNonStreaming,
  ): Promise<OpenAIResponse> {
    const scenario = parseFixtureScenario(inputTexts(body));
    await wait(this.delay(this.delays.promptMs, scenario));
    if (scenario === 'refused') {
      return responseBody([{ type: 'refusal', refusal: 'Fixture refusal.' }]);
    }
    return responseBody([
      {
        type: 'output_text',
        text: preparedPromptJson(scenario),
        annotations: [],
      },
    ]);
  }

  private async generateImage(
    body: ImageEditParamsNonStreaming,
  ): Promise<ImagesResponse> {
    const scenario = parseFixtureScenario(body.prompt);
    if (scenario === 'timeout') {
      await wait(this.delays.timeoutMs);
      throw new APIConnectionTimeoutError();
    }
    await wait(this.delay(this.delays.imageMs, scenario));
    if (scenario === 'billing') {
      throw APIError.generate(
        429,
        {
          error: {
            code: 'insufficient_quota',
            type: 'insufficient_quota',
            message: 'Fixture quota.',
          },
        },
        undefined,
        new Headers({ 'x-request-id': `fixture_req_${randomUUID()}` }),
      );
    }
    const size = parseImageSize(body.size ?? FIXTURE.IMAGE_SIZE);
    const png = await renderFixtureImage(
      size.ok
        ? size.size
        : { width: 1024, height: 1280, value: FIXTURE.IMAGE_SIZE },
      await imageBytes(body),
    );
    return {
      created: Math.floor(Date.now() / 1000),
      data: [{ b64_json: png.toString('base64') }],
    };
  }

  private delay(baseMs: number, scenario: FixtureScenario | null): number {
    return scenario === 'slow' ? baseMs * FIXTURE.SLOW_FACTOR : baseMs;
  }
}
