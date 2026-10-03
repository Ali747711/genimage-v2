import { basename } from 'node:path';

import {
  imageSpec,
  notCalled,
  runCall,
  writeInputs,
  writeOutput,
} from './spike-run-steps';
import type {
  LiveRunDeps,
  ManualPromptRecord,
  ManualRunContext,
  ManualRunRecord,
} from './spike.types';

/**
 * One manual-prompt live run (PRD §4.1 baseline): no prompt-preparation call and exactly one
 * image call with the owner's prompt sent verbatim — no server copy section is appended.
 * Same inputs, settings and records as an auto run; both prompt files exist before the call.
 */

const MANUAL_PROMPT_FILE = 'manual-prompt.txt';
const FINAL_PROMPT_FILE = 'final-prompt.txt';

function manualPromptRecord(ctx: ManualRunContext): ManualPromptRecord {
  const { manualPrompt } = ctx;
  return {
    sourceFile: basename(manualPrompt.sourcePath),
    files: [MANUAL_PROMPT_FILE, FINAL_PROMPT_FILE],
    length: manualPrompt.length,
    sha256: manualPrompt.sha256,
    sentVerbatim: true,
    copySectionAppended: false,
  };
}

export async function executeManualRun(
  ctx: ManualRunContext,
  deps: LiveRunDeps,
): Promise<ManualRunRecord> {
  const startedAt = deps.now().toISOString();
  const { text } = ctx.manualPrompt;
  await writeInputs(ctx, deps.folder);
  await deps.folder.writeText(MANUAL_PROMPT_FILE, text);
  await deps.folder.writeText(FINAL_PROMPT_FILE, text);
  const image = await runCall(
    imageSpec(ctx, deps, 'manual', text),
    ctx.runId,
    deps,
  );
  const output = image.ok ? await writeOutput(deps.folder, image.value) : null;
  const record: ManualRunRecord = {
    runId: ctx.runId,
    label: ctx.label,
    mode: 'manual',
    status: output ? 'completed' : 'failed',
    startedAt,
    finishedAt: deps.now().toISOString(),
    manualPrompt: manualPromptRecord(ctx),
    promptCall: notCalled('not_applicable', null),
    imageCall: image.record,
    output,
  };
  await deps.folder.writeJson('run.json', record);
  return record;
}
