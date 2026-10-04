import OpenAI from 'openai';

/**
 * A real SDK client whose transport is an in-process fake fetch.
 * The `.invalid` base URL can never resolve, so nothing reaches OpenAI even if the fake were bypassed.
 */

export const FAKE_API_KEY = 'sk-test-not-a-real-key';
export const FAKE_BASE_URL = 'https://openai.invalid/v1';

export type FakeReply =
  | {
      readonly status: number;
      readonly body: unknown;
      readonly requestId?: string;
    }
  | { readonly fail: 'timeout' | 'connection' };

/** A fixed reply, or a function that decides (and may wait) when the request arrives. */
export type FakeReplySource =
  FakeReply | ((request: CapturedRequest) => FakeReply | Promise<FakeReply>);

export interface CapturedRequest {
  readonly url: string;
  readonly method: string;
  readonly headers: Headers;
  readonly json: unknown;
  readonly form: FormData | null;
}

interface FakeClientOptions {
  readonly maxRetries?: number;
  readonly timeoutMs?: number;
}

async function capture(
  input: string | URL | Request,
  init: RequestInit | undefined,
): Promise<CapturedRequest> {
  const url = input instanceof Request ? input.url : String(input);
  const headers = new Headers(init?.headers);
  const contentType = headers.get('content-type') ?? '';
  const body = init?.body ?? null;
  const isMultipart =
    body instanceof FormData || contentType.includes('multipart/form-data');
  const form = isMultipart
    ? body instanceof FormData
      ? body
      : await new Response(body, { headers }).formData()
    : null;
  const json: unknown = typeof body === 'string' ? JSON.parse(body) : null;
  return { url, method: init?.method ?? 'GET', headers, json, form };
}

function waitForAbort(
  signal: AbortSignal | null | undefined,
): Promise<Response> {
  return new Promise((_resolve, reject) => {
    signal?.addEventListener('abort', () => {
      // A same-realm Error named AbortError: Jest's DOMException fails the SDK's instanceof check.
      reject(
        Object.assign(new Error('The operation was aborted.'), {
          name: 'AbortError',
        }),
      );
    });
  });
}

function toResponse(reply: Exclude<FakeReply, { fail: string }>): Response {
  return new Response(JSON.stringify(reply.body), {
    status: reply.status,
    headers: {
      'content-type': 'application/json',
      ...(reply.requestId ? { 'x-request-id': reply.requestId } : {}),
    },
  });
}

export function createFakeOpenAI(
  replies: readonly FakeReplySource[],
  options: FakeClientOptions = {},
): { client: OpenAI; requests: CapturedRequest[] } {
  const queue = [...replies];
  const requests: CapturedRequest[] = [];
  const fetch = async (
    input: string | URL | Request,
    init?: RequestInit,
  ): Promise<Response> => {
    const captured = await capture(input, init);
    requests.push(captured);
    const source = queue.shift();
    if (!source) {
      throw new Error('Fake OpenAI: unexpected extra request');
    }
    const reply =
      typeof source === 'function' ? await source(captured) : source;
    if ('fail' in reply) {
      return reply.fail === 'timeout'
        ? waitForAbort(init?.signal)
        : Promise.reject(new TypeError('fetch failed'));
    }
    return toResponse(reply);
  };
  // Exposing Response stops the SDK's FormData support probe from calling the fake.
  const client = new OpenAI({
    apiKey: FAKE_API_KEY,
    baseURL: FAKE_BASE_URL,
    fetch: Object.assign(fetch, { Response }),
    maxRetries: options.maxRetries ?? 0,
    timeout: options.timeoutMs ?? 5_000,
  });
  return { client, requests };
}

interface FakeResponseOptions {
  readonly status?: string;
  readonly incompleteReason?: string;
  readonly content?: readonly Record<string, unknown>[];
}

/** A minimal Responses API body; `content` overrides the default output_text part. */
export function fakeResponseBody(
  outputText: string,
  options: FakeResponseOptions = {},
): Record<string, unknown> {
  return {
    id: 'resp_fake_1',
    object: 'response',
    created_at: 1_790_000_000,
    model: 'gpt-6-luna',
    status: options.status ?? 'completed',
    incomplete_details: options.incompleteReason
      ? { reason: options.incompleteReason }
      : null,
    error: null,
    output: [
      {
        id: 'msg_fake_1',
        type: 'message',
        role: 'assistant',
        status: 'completed',
        content: options.content ?? [
          { type: 'output_text', text: outputText, annotations: [] },
        ],
      },
    ],
    usage: {
      input_tokens: 1200,
      input_tokens_details: { cached_tokens: 0, cache_write_tokens: 0 },
      output_tokens: 600,
      output_tokens_details: { reasoning_tokens: 200 },
      total_tokens: 1800,
    },
  };
}

export function fakeImageBody(
  b64: string | null,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    created: 1_790_000_000,
    background: 'opaque',
    output_format: 'png',
    quality: 'high',
    size: '1024x1280',
    data: b64 === null ? [] : [{ b64_json: b64 }],
    usage: {
      input_tokens: 900,
      input_tokens_details: { image_tokens: 800, text_tokens: 100 },
      output_tokens: 4000,
      total_tokens: 4900,
    },
    ...extra,
  };
}

export function apiErrorBody(
  code: string | null,
  type = 'invalid_request_error',
  param: string | null = null,
): Record<string, unknown> {
  return {
    error: {
      message: `Upstream says ${code ?? 'nothing'}; key sk-proj-ABCD****WXYZ`,
      type,
      code,
      param,
    },
  };
}
