/**
 * T2 OpenAI spike. Default is a dry run (no client, no key, no network, no files).
 * `--live --max-prompt-calls P --max-image-calls I` performs one capped, ledgered run.
 * Auto mode: one prompt call, then at most one image call. `--manual-prompt <file>`:
 * one image call with the owner's prompt verbatim (PRD §4.1 baseline). Never retries.
 * See scripts/openai-spike/ for the pieces.
 */
import { resolve } from 'node:path';

import { OPENAI_ENV, OPENAI_PUBLIC_ENV_NAMES } from '../src/libs/config';
import { loadOpenAIConfig } from '../src/libs/openai/openai-config';
import { createOpenAIClient } from '../src/openai/openai.client';
import { OpenAIService } from '../src/openai/openai.service';
import {
  messageOf,
  parseSpikeArgs,
  SPIKE_USAGE,
  SpikeUsageError,
} from './openai-spike/spike-args';
import { runCappedLive } from './openai-spike/spike-capped-run';
import { runDryRun } from './openai-spike/spike-dry-run';
import { readEnvFile } from './openai-spike/spike-env';
import { appendLedgerEntry } from './openai-spike/spike-ledger';
import { executeLiveRun } from './openai-spike/spike-live-run';
import { loadManualPrompt } from './openai-spike/spike-manual-prompt';
import { executeManualRun } from './openai-spike/spike-manual-run';
import { buildRunId, createRunFolder } from './openai-spike/spike-run-folder';
import { loadSample } from './openai-spike/spike-sample';
import { renderRunSummary } from './openai-spike/spike-summary';
import type {
  LiveRunContext,
  LiveRunDeps,
  LiveSpikeArgs,
  LoadedSample,
  ManualPrompt,
  RunRecord,
} from './openai-spike/spike.types';

function print(text: string): void {
  process.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
}

function executeRun(
  ctx: LiveRunContext,
  deps: LiveRunDeps,
  manualPrompt: ManualPrompt | null,
): Promise<RunRecord> {
  return manualPrompt
    ? executeManualRun({ ...ctx, manualPrompt }, deps)
    : executeLiveRun(ctx, deps);
}

async function liveRun(
  args: LiveSpikeArgs,
  sample: LoadedSample,
  manualPrompt: ManualPrompt | null,
): Promise<number> {
  const env = readEnvFile(args.envFile, [
    ...OPENAI_PUBLIC_ENV_NAMES,
    OPENAI_ENV.API_KEY,
  ]);
  const config = loadOpenAIConfig(env);
  if (!config.readiness.ready || !config.settings || !config.apiKey) {
    print(`Not ready: ${JSON.stringify(config.readiness)}`);
    return 1;
  }
  const { apiKey, settings } = config;
  const outDir = resolve(args.outDir);
  const runId = buildRunId(new Date(), args.label);
  // The lock is held from before the ledger read until the run ends (see spike-capped-run).
  const outcome = await runCappedLive(
    {
      outDir,
      caps: args.caps,
      mode: manualPrompt ? 'manual' : 'auto',
      runId,
      label: args.label,
      pid: process.pid,
    },
    async (ledgerPath) => {
      const folder = await createRunFolder(outDir, runId);
      const client = createOpenAIClient(apiKey, settings.timeoutMs);
      const deps: LiveRunDeps = {
        service: new OpenAIService(config, client),
        appendLedger: (entry) => appendLedgerEntry(ledgerPath, entry),
        folder,
        now: () => new Date(),
      };
      const ctx = { runId, label: args.label, settings, sample };
      const record = await executeRun(ctx, deps, manualPrompt);
      return { record, dir: folder.dir };
    },
  );
  print(outcome.message);
  if (outcome.status === 'refused') {
    return 1;
  }
  print(renderRunSummary(outcome.value.record, outcome.value.dir));
  return outcome.value.record.status === 'completed' ? 0 : 1;
}

async function main(argv: readonly string[]): Promise<number> {
  const args = parseSpikeArgs(argv);
  const sample = await loadSample(args.samplePath);
  // Validated before any lock or ledger line, so a bad prompt file never counts as an attempt.
  const manualPrompt = args.manualPromptPath
    ? await loadManualPrompt(args.manualPromptPath)
    : null;
  if (args.live) {
    return liveRun(args, sample, manualPrompt);
  }
  const dry = runDryRun(args, sample, manualPrompt);
  print(dry.text);
  return dry.exitCode;
}

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    const usage = error instanceof SpikeUsageError ? `\n${SPIKE_USAGE}` : '';
    process.stderr.write(
      `openai-spike: ${messageOf(error, 'unexpected error')}${usage}\n`,
    );
    process.exitCode = 2;
  },
);
