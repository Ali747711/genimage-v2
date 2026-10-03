/**
 * T2 OpenAI spike. Default is a dry run (no client, no key, no network, no files).
 * `--live --max-runs N` performs one capped, ledgered run: one prompt call, then at most
 * one image call. Never retries. See scripts/openai-spike/ for the pieces.
 */
import { join, resolve } from 'node:path';

import { OPENAI_ENV, OPENAI_PUBLIC_ENV_NAMES } from '../src/libs/config';
import {
  loadOpenAIConfig,
  readOpenAISettings,
} from '../src/libs/openai/openai-config';
import { createOpenAIClient } from '../src/openai/openai.client';
import { OpenAIService } from '../src/openai/openai.service';
import {
  messageOf,
  parseSpikeArgs,
  SPIKE_USAGE,
  SpikeUsageError,
} from './openai-spike/spike-args';
import { runCappedLive } from './openai-spike/spike-capped-run';
import { renderDryRun } from './openai-spike/spike-dry-run';
import { readEnvFile } from './openai-spike/spike-env';
import { appendLedgerEntry } from './openai-spike/spike-ledger';
import { executeLiveRun } from './openai-spike/spike-live-run';
import { buildRunId, createRunFolder } from './openai-spike/spike-run-folder';
import { loadSample } from './openai-spike/spike-sample';
import type {
  LoadedSample,
  RunRecord,
  SpikeArgs,
} from './openai-spike/spike.types';

function print(text: string): void {
  process.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
}

function dryRun(args: SpikeArgs, sample: LoadedSample): number {
  // Only non-secret names are read from the env file in a dry run.
  const settingsResult = readOpenAISettings(
    readEnvFile(args.envFile, OPENAI_PUBLIC_ENV_NAMES),
  );
  const runFolder = join(
    resolve(args.outDir),
    buildRunId(new Date(), args.label),
  );
  print(renderDryRun({ sample, settingsResult, runFolder, label: args.label }));
  return settingsResult.settings ? 0 : 1;
}

function summarize(record: RunRecord, dir: string): string {
  const lines = [
    `Run ${record.runId}: ${record.status}`,
    `  prompt call: ${record.promptCall.status} requestId=${record.promptCall.requestId ?? '-'} ${record.promptCall.durationMs ?? '-'} ms`,
    `  image call:  ${record.imageCall.status} requestId=${record.imageCall.requestId ?? '-'} ${record.imageCall.durationMs ?? '-'} ms`,
    record.output
      ? `  output: ${record.output.file} ${record.output.mimeType} ${record.output.width}x${record.output.height} ratio=${record.output.aspectRatio} matchesRequestedSize=${record.output.matchesRequestedSize}`
      : `  error: ${JSON.stringify(record.promptCall.error ?? record.imageCall.error)}`,
    `  folder: ${dir}`,
  ];
  return lines.join('\n');
}

async function liveRun(args: SpikeArgs, sample: LoadedSample): Promise<number> {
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
      maxRuns: args.maxRuns ?? 0,
      runId,
      label: args.label,
      pid: process.pid,
    },
    async (ledgerPath) => {
      const folder = await createRunFolder(outDir, runId);
      const client = createOpenAIClient(apiKey, settings.timeoutMs);
      const record = await executeLiveRun(
        { runId, label: args.label, settings, sample },
        {
          service: new OpenAIService(config, client),
          appendLedger: (entry) => appendLedgerEntry(ledgerPath, entry),
          folder,
          now: () => new Date(),
        },
      );
      return { record, dir: folder.dir };
    },
  );
  print(outcome.message);
  if (outcome.status === 'refused') {
    return 1;
  }
  print(summarize(outcome.value.record, outcome.value.dir));
  return outcome.value.record.status === 'completed' ? 0 : 1;
}

async function main(argv: readonly string[]): Promise<number> {
  const args = parseSpikeArgs(argv);
  const sample = await loadSample(args.samplePath);
  return args.live ? liveRun(args, sample) : dryRun(args, sample);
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
