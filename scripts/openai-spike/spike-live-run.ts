import {
  assembleFinalPrompt,
  PROMPT_TEMPLATE_VERSION,
} from '../../src/libs/openai/prompt-contract';
import type { PreparePromptResult } from '../../src/libs/types/openai.types';
import {
  type CallSpec,
  imageSpec,
  notCalled,
  runCall,
  writeInputs,
  writeOutput,
} from './spike-run-steps';
import type {
  AutoRunRecord,
  CallRecord,
  LiveRunContext,
  LiveRunDeps,
  OutputRecord,
  RunFolderWriter,
} from './spike.types';

/**
 * One auto-mode live run: at most one prompt call, then at most one image call. Each call
 * is preceded by a ledger attempt line; the final prompt is on disk before the image call.
 */

interface Finish {
  readonly startedAt: string;
  readonly promptCall: CallRecord;
  readonly imageCall: CallRecord;
  readonly prepared: PreparePromptResult | null;
  readonly output: OutputRecord | null;
}

async function finish(
  ctx: LiveRunContext,
  deps: LiveRunDeps,
  state: Finish,
): Promise<AutoRunRecord> {
  const record: AutoRunRecord = {
    runId: ctx.runId,
    label: ctx.label,
    mode: 'auto',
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

function promptSpec(
  ctx: LiveRunContext,
  deps: LiveRunDeps,
): CallSpec<PreparePromptResult> {
  const { sample } = ctx;
  return {
    call: 'prompt',
    mode: 'auto',
    model: ctx.settings.promptModel,
    invoke: () =>
      deps.service.preparePrompt({
        productImage: sample.product.input,
        inspirationImage: sample.inspiration.input,
        seller: sample.seller,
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
): Promise<AutoRunRecord> {
  const startedAt = deps.now().toISOString();
  await writeInputs(ctx, deps.folder);
  const prompt = await runCall(promptSpec(ctx, deps), ctx.runId, deps);
  if (!prompt.ok) {
    return finish(ctx, deps, {
      startedAt,
      promptCall: prompt.record,
      imageCall: notCalled('skipped', ctx.settings.imageModel),
      prepared: null,
      output: null,
    });
  }
  const finalPrompt = await persistPrompt(ctx, deps.folder, prompt.value);
  const image = await runCall(
    imageSpec(ctx, deps, 'auto', finalPrompt),
    ctx.runId,
    deps,
  );
  const output = image.ok ? await writeOutput(deps.folder, image.value) : null;
  return finish(ctx, deps, {
    startedAt,
    promptCall: prompt.record,
    imageCall: image.record,
    prepared: prompt.value,
    output,
  });
}
