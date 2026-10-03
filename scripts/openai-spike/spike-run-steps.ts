import { toOpenAICallError } from '../../src/libs/openai/error-mapping';
import { buildSettingsSnapshot } from '../../src/libs/openai/openai-requests';
import type { SupportedImageFormat } from '../../src/libs/types/image.types';
import type {
  GenerateImageResult,
  OpenAIStage,
} from '../../src/libs/types/openai.types';
import type { LedgerEntry } from './spike-ledger';
import type {
  CallRecord,
  LiveRunContext,
  LiveRunDeps,
  OutputRecord,
  RunFolderWriter,
  SpikeMode,
} from './spike.types';

/**
 * Steps shared by the auto and manual live runs. `runCall` is the only place a provider
 * call is made: attempt line first, exactly one invocation, outcome line after. No retry.
 */

export type CallResult<T> =
  | { readonly ok: true; readonly value: T; readonly record: CallRecord }
  | { readonly ok: false; readonly record: CallRecord };

export interface CallSpec<T> {
  readonly call: OpenAIStage;
  readonly mode: SpikeMode;
  readonly model: string;
  readonly invoke: () => Promise<T>;
}

const EXTENSION: Readonly<Record<SupportedImageFormat, string>> = {
  jpeg: 'jpg',
  png: 'png',
  webp: 'webp',
};

/** Saves both inputs, the seller input and the settings snapshot (same set in every mode). */
export async function writeInputs(
  ctx: LiveRunContext,
  folder: RunFolderWriter,
): Promise<void> {
  const { product, inspiration, seller } = ctx.sample;
  await folder.writeBytes(
    `product.${EXTENSION[product.inspection.format]}`,
    product.input.bytes,
  );
  await folder.writeBytes(
    `inspiration.${EXTENSION[inspiration.inspection.format]}`,
    inspiration.input.bytes,
  );
  await folder.writeJson('seller-input.json', seller);
  await folder.writeJson('settings.json', buildSettingsSnapshot(ctx.settings));
}

function outcomeEntry(
  runId: string,
  call: OpenAIStage,
  record: CallRecord,
  ts: string,
): LedgerEntry {
  return {
    event: 'outcome',
    ts,
    runId,
    call,
    status: record.status === 'success' ? 'success' : 'failure',
    requestId: record.requestId,
    durationMs: record.durationMs,
    usage: record.usage,
    error: record.error,
  };
}

function failureRecord(
  spec: CallSpec<unknown>,
  error: unknown,
  durationMs: number,
): CallRecord {
  const safe = toOpenAICallError(error, spec.call).toSafeJSON();
  return {
    status: 'failure',
    model: spec.model,
    requestId: safe.requestId,
    durationMs,
    usage: null,
    error: safe,
  };
}

export async function runCall<
  T extends { requestId: string | null; usage: unknown; durationMs: number },
>(spec: CallSpec<T>, runId: string, deps: LiveRunDeps): Promise<CallResult<T>> {
  await deps.appendLedger({
    event: 'attempt',
    ts: deps.now().toISOString(),
    runId,
    mode: spec.mode,
    call: spec.call,
    model: spec.model,
  });
  const startedAt = Date.now();
  const result: CallResult<T> = await spec.invoke().then(
    (value) => ({
      ok: true as const,
      value,
      record: {
        status: 'success' as const,
        model: spec.model,
        requestId: value.requestId,
        durationMs: value.durationMs,
        usage: value.usage,
        error: null,
      },
    }),
    (error: unknown) => ({
      ok: false as const,
      record: failureRecord(spec, error, Date.now() - startedAt),
    }),
  );
  const ts = deps.now().toISOString();
  await deps.appendLedger(outcomeEntry(runId, spec.call, result.record, ts));
  return result;
}

/** One images.edit call with [product, inspiration] and the given prompt. */
export function imageSpec(
  ctx: LiveRunContext,
  deps: LiveRunDeps,
  mode: SpikeMode,
  finalPrompt: string,
): CallSpec<GenerateImageResult> {
  const { sample } = ctx;
  return {
    call: 'image',
    mode,
    model: ctx.settings.imageModel,
    invoke: () =>
      deps.service.generateImage({
        productImage: sample.product.input,
        inspirationImage: sample.inspiration.input,
        finalPrompt,
      }),
  };
}

export async function writeOutput(
  folder: RunFolderWriter,
  result: GenerateImageResult,
): Promise<OutputRecord> {
  const { image } = result;
  const file = `output.${EXTENSION[image.format]}`;
  await folder.writeBytes(file, image.bytes);
  return {
    file,
    mimeType: image.mimeType,
    width: image.width,
    height: image.height,
    aspectRatio: result.aspectRatio,
    requestedSize: result.requestedSize,
    matchesRequestedSize: result.matchesRequestedSize,
    matchesRequestedFormat: result.matchesRequestedFormat,
    hasAlpha: image.hasAlpha,
    isOpaque: image.isOpaque,
    byteLength: image.bytes.length,
  };
}

/** A call that was not made: `skipped` after an earlier failure, `not_applicable` by mode. */
export function notCalled(
  status: 'skipped' | 'not_applicable',
  model: string | null,
): CallRecord {
  return {
    status,
    model,
    requestId: null,
    durationMs: null,
    usage: null,
    error: null,
  };
}
