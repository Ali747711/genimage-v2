import { toOpenAICallError } from '../../src/libs/openai/error-mapping';
import { buildSettingsSnapshot } from '../../src/libs/openai/openai-requests';
import {
  assembleFinalPrompt,
  PROMPT_TEMPLATE_VERSION,
} from '../../src/libs/openai/prompt-contract';
import type { SupportedImageFormat } from '../../src/libs/types/image.types';
import type {
  GenerateImageResult,
  OpenAISettings,
  OpenAIStage,
  PreparePromptResult,
} from '../../src/libs/types/openai.types';
import type { OpenAIService } from '../../src/openai/openai.service';
import type { LedgerEntry } from './spike-ledger';
import type {
  CallRecord,
  LoadedSample,
  OutputRecord,
  RunFolderWriter,
  RunRecord,
} from './spike.types';

/**
 * One live run: at most one prompt call, then at most one image call. Each call is
 * preceded by a ledger attempt line; the final prompt is on disk before the image call.
 */

export interface LiveRunContext {
  readonly runId: string;
  readonly label: string;
  readonly settings: OpenAISettings;
  readonly sample: LoadedSample;
}

export interface LiveRunDeps {
  readonly service: Pick<OpenAIService, 'preparePrompt' | 'generateImage'>;
  readonly appendLedger: (entry: LedgerEntry) => Promise<void>;
  readonly folder: RunFolderWriter;
  readonly now: () => Date;
}

type CallResult<T> =
  | { readonly ok: true; readonly value: T; readonly record: CallRecord }
  | { readonly ok: false; readonly record: CallRecord };

interface CallSpec<T> {
  readonly call: OpenAIStage;
  readonly model: string;
  readonly invoke: () => Promise<T>;
}

interface Finish {
  readonly startedAt: string;
  readonly promptCall: CallRecord;
  readonly imageCall: CallRecord;
  readonly prepared: PreparePromptResult | null;
  readonly output: OutputRecord | null;
}

const EXTENSION: Readonly<Record<SupportedImageFormat, string>> = {
  jpeg: 'jpg',
  png: 'png',
  webp: 'webp',
};

async function writeInputs(ctx: LiveRunContext, folder: RunFolderWriter) {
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
  ctx: LiveRunContext,
  call: OpenAIStage,
  record: CallRecord,
  ts: string,
): LedgerEntry {
  return {
    event: 'outcome',
    ts,
    runId: ctx.runId,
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

async function runCall<
  T extends { requestId: string | null; usage: unknown; durationMs: number },
>(
  spec: CallSpec<T>,
  ctx: LiveRunContext,
  deps: LiveRunDeps,
): Promise<CallResult<T>> {
  await deps.appendLedger({
    event: 'attempt',
    ts: deps.now().toISOString(),
    runId: ctx.runId,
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
  await deps.appendLedger(outcomeEntry(ctx, spec.call, result.record, ts));
  return result;
}

async function writeOutput(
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

async function finish(
  ctx: LiveRunContext,
  deps: LiveRunDeps,
  state: Finish,
): Promise<RunRecord> {
  const record: RunRecord = {
    runId: ctx.runId,
    label: ctx.label,
    status: state.output ? 'completed' : 'failed',
    startedAt: state.startedAt,
    finishedAt: deps.now().toISOString(),
    templateVersion: PROMPT_TEMPLATE_VERSION,
    promptCall: state.promptCall,
    imageCall: state.imageCall,
    conceptSummary: state.prepared?.prepared.conceptSummary ?? null,
    warnings: state.prepared?.prepared.warnings ?? [],
    output: state.output,
  };
  await deps.folder.writeJson('run.json', record);
  return record;
}

function skipped(model: string): CallRecord {
  return {
    status: 'skipped',
    model,
    requestId: null,
    durationMs: null,
    usage: null,
    error: null,
  };
}

function promptSpec(
  ctx: LiveRunContext,
  deps: LiveRunDeps,
): CallSpec<PreparePromptResult> {
  const { sample } = ctx;
  return {
    call: 'prompt',
    model: ctx.settings.promptModel,
    invoke: () =>
      deps.service.preparePrompt({
        productImage: sample.product.input,
        inspirationImage: sample.inspiration.input,
        seller: sample.seller,
      }),
  };
}

function imageSpec(
  ctx: LiveRunContext,
  deps: LiveRunDeps,
  finalPrompt: string,
): CallSpec<GenerateImageResult> {
  const { sample } = ctx;
  return {
    call: 'image',
    model: ctx.settings.imageModel,
    invoke: () =>
      deps.service.generateImage({
        productImage: sample.product.input,
        inspirationImage: sample.inspiration.input,
        finalPrompt,
      }),
  };
}

/** Writes the prepared prompt and the assembled final prompt; returns the latter. */
async function persistPrompt(
  ctx: LiveRunContext,
  folder: RunFolderWriter,
  result: PreparePromptResult,
): Promise<string> {
  const { seller } = ctx.sample;
  await folder.writeJson('prepared-prompt.json', {
    ...result.prepared,
    model: result.model,
    templateVersion: result.templateVersion,
    requestId: result.requestId,
  });
  const finalPrompt = assembleFinalPrompt(
    result.prepared.generationPrompt,
    seller.exactText,
    seller.posterLanguage,
  );
  await folder.writeText('final-prompt.txt', finalPrompt);
  return finalPrompt;
}

export async function executeLiveRun(
  ctx: LiveRunContext,
  deps: LiveRunDeps,
): Promise<RunRecord> {
  const startedAt = deps.now().toISOString();
  await writeInputs(ctx, deps.folder);
  const prompt = await runCall(promptSpec(ctx, deps), ctx, deps);
  if (!prompt.ok) {
    return finish(ctx, deps, {
      startedAt,
      promptCall: prompt.record,
      imageCall: skipped(ctx.settings.imageModel),
      prepared: null,
      output: null,
    });
  }
  const finalPrompt = await persistPrompt(ctx, deps.folder, prompt.value);
  const image = await runCall(imageSpec(ctx, deps, finalPrompt), ctx, deps);
  const output = image.ok ? await writeOutput(deps.folder, image.value) : null;
  return finish(ctx, deps, {
    startedAt,
    promptCall: prompt.record,
    imageCall: image.record,
    prepared: prompt.value,
    output,
  });
}
