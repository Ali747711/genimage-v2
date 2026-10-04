import { join, resolve } from 'node:path';

import { OPENAI, OPENAI_PUBLIC_ENV_NAMES } from '../../src/libs/config';
import { readOpenAISettings } from '../../src/libs/openai/openai-config';
import { buildSettingsSnapshot } from '../../src/libs/openai/openai-requests';
import {
  assembleFinalPrompt,
  buildSellerBrief,
  PROMPT_INSTRUCTIONS,
} from '../../src/libs/openai/prompt-contract';
import type {
  OpenAISettingsResult,
  OpenAISettingsSnapshot,
} from '../../src/libs/types/openai.types';
import { readEnvFile } from './spike-env';
import { buildRunId } from './spike-run-folder';
import type {
  LoadedImage,
  LoadedSample,
  ManualPrompt,
  SpikeArgs,
} from './spike.types';

/**
 * Dry run: reads only non-secret env names and renders the plan as text. It never
 * receives a key or a client, makes no request and writes no file.
 */

export interface DryRunPlan {
  readonly sample: LoadedSample;
  readonly settingsResult: OpenAISettingsResult;
  readonly runFolder: string;
  readonly label: string;
  /** Present in manual mode: one image call with this prompt, no prompt call. */
  readonly manualPrompt?: ManualPrompt | null;
}

const PLACEHOLDER_PROMPT =
  '[generationPrompt returned by the prompt model goes here]';

/** Node fetch's default undici headers timeout; larger SDK timeouts do not extend it. */
const NODE_FETCH_HEADERS_TIMEOUT_MS = 300_000;

function block(title: string, body: string): string[] {
  return ['', `--- ${title} ---`, body, `--- end ${title} ---`];
}

function describeImage(
  index: number,
  role: string,
  image: LoadedImage,
): string {
  const i = image.inspection;
  return [
    `  ${index}. ${role.padEnd(11)}`,
    `${i.format} ${i.width}x${i.height}`,
    `alpha=${i.hasAlpha ? 'yes' : 'no'}`,
    `opaque=${i.isOpaque ? 'yes' : 'no'}`,
    `orientation=${i.orientation ?? '-'}`,
    `${i.byteLength} bytes`,
    image.path,
  ].join(' ');
}

function readinessLine(result: OpenAISettingsResult): string {
  if (result.settings) {
    return 'Readiness (non-secret settings): READY';
  }
  const missing = result.missing.join(', ') || '-';
  const invalid = result.invalid.join(', ') || '-';
  return `Readiness (non-secret settings): NOT READY (missing: ${missing}; invalid: ${invalid})`;
}

function imageCallLine(index: number, s: OpenAISettingsSnapshot): string {
  return `  ${index}. Image call: images.edit model=${s.imageModel} image=[product, inspiration] size=${s.imageSize} quality=${s.imageQuality} n=${s.imageCount} background=${s.imageBackground} output_format=${s.imageOutputFormat}`;
}

function callLines(
  result: OpenAISettingsResult,
  manual: ManualPrompt | null,
): string[] {
  if (!result.settings) {
    return ['  Calls cannot be planned until the settings above are fixed.'];
  }
  const s = buildSettingsSnapshot(result.settings);
  const runtime = `SDK openai ${s.sdkVersion}; timeout=${s.timeoutMs} ms; retries=${s.maxRetries} (client and per request)`;
  const lines = manual
    ? [imageCallLine(1, s), `  ${runtime}`]
    : [
        `  1. Prompt call: responses.create model=${s.promptModel} reasoning.effort=${s.promptReasoningEffort} max_output_tokens=${s.promptMaxOutputTokens} store=false text.format=${OPENAI.STRUCTURED_OUTPUT_NAME} (strict) image detail=${s.promptImageDetail}`,
        imageCallLine(2, s),
        `  Template ${s.templateVersion}; ${runtime}`,
      ];
  return s.timeoutMs > NODE_FETCH_HEADERS_TIMEOUT_MS
    ? [
        ...lines,
        '  Note: Node fetch still gives up after ~300 s without response headers unless an undici Agent is configured.',
      ]
    : lines;
}

function header(plan: DryRunPlan): string[] {
  const { seller } = plan.sample;
  const copyLines = seller.exactText?.trim()
    ? `${seller.exactText.split('\n').length} line(s)`
    : 'none';
  return [
    'OpenAI spike — DRY RUN (no network calls)',
    'OpenAI client: not constructed',
    'OPENAI_API_KEY: not read',
    `Sample: ${plan.sample.samplePath}`,
    `Label: ${plan.label}`,
    `Live run folder would be: ${plan.runFolder} (not created)`,
    `Seller input: valid (posterLanguage=${seller.posterLanguage}, exact copy: ${copyLines})`,
  ];
}

function autoSections(plan: DryRunPlan): string[] {
  const { seller } = plan.sample;
  return [
    'Planned provider calls per run: prompt calls=1, image calls=1 (image call skipped if the prompt call fails)',
    ...callLines(plan.settingsResult, null),
    ...block('Seller brief (prompt call input)', buildSellerBrief(seller)),
    ...block(
      'Final prompt preview (placeholder generationPrompt)',
      assembleFinalPrompt(
        PLACEHOLDER_PROMPT,
        seller.exactText,
        seller.posterLanguage,
      ),
    ),
    ...block('Prompt instructions (server-owned)', PROMPT_INSTRUCTIONS),
  ];
}

function manualSections(plan: DryRunPlan, manual: ManualPrompt): string[] {
  return [
    'Planned provider calls per run: prompt calls=0, image calls=1 (no prompt-preparation call)',
    ...callLines(plan.settingsResult, manual),
    `Manual prompt: ${manual.sourcePath} length=${manual.length} (limit ${OPENAI.IMAGE_PROMPT_MAX_CHARS}) sha256=${manual.sha256}`,
    'Sent verbatim as the image prompt; no copy section appended. Saved as manual-prompt.txt and final-prompt.txt before the call.',
    ...block('Manual prompt (sent verbatim)', manual.text),
  ];
}

export function renderDryRun(plan: DryRunPlan): string {
  const { sample, settingsResult } = plan;
  const manual = plan.manualPrompt ?? null;
  return [
    ...header(plan),
    ...(manual
      ? [
          'Mode: manual prompt (image call only); seller input is saved, not sent',
        ]
      : []),
    '',
    manual
      ? 'Images, in the order sent to the image call:'
      : 'Images, in the order sent to both calls:',
    describeImage(1, 'product', sample.product),
    describeImage(2, 'inspiration', sample.inspiration),
    '',
    readinessLine(settingsResult),
    ...(manual ? manualSections(plan, manual) : autoSections(plan)),
    '',
    'Ledger: not read or written in dry run.',
    '',
  ].join('\n');
}

export interface DryRunResult {
  readonly text: string;
  readonly exitCode: number;
}

/** Only non-secret names are read from the env file; nothing is created on disk. */
export function runDryRun(
  args: Pick<SpikeArgs, 'envFile' | 'outDir' | 'label'>,
  sample: LoadedSample,
  manualPrompt: ManualPrompt | null,
  now: Date = new Date(),
): DryRunResult {
  const settingsResult = readOpenAISettings(
    readEnvFile(args.envFile, OPENAI_PUBLIC_ENV_NAMES),
  );
  const runFolder = join(resolve(args.outDir), buildRunId(now, args.label));
  const text = renderDryRun({
    sample,
    settingsResult,
    runFolder,
    label: args.label,
    manualPrompt,
  });
  return { text, exitCode: settingsResult.settings ? 0 : 1 };
}
