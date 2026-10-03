import { OPENAI } from '../../src/libs/config';
import { buildSettingsSnapshot } from '../../src/libs/openai/openai-requests';
import {
  assembleFinalPrompt,
  buildSellerBrief,
  PROMPT_INSTRUCTIONS,
} from '../../src/libs/openai/prompt-contract';
import type { OpenAISettingsResult } from '../../src/libs/types/openai.types';
import type { LoadedImage, LoadedSample } from './spike.types';

/** Pure text rendering of a dry run. It receives no client and no key by construction. */

export interface DryRunPlan {
  readonly sample: LoadedSample;
  readonly settingsResult: OpenAISettingsResult;
  readonly runFolder: string;
  readonly label: string;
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

function callLines(result: OpenAISettingsResult): string[] {
  if (!result.settings) {
    return ['  Calls cannot be planned until the settings above are fixed.'];
  }
  const s = buildSettingsSnapshot(result.settings);
  const lines = [
    `  1. Prompt call: responses.create model=${s.promptModel} reasoning.effort=${s.promptReasoningEffort} max_output_tokens=${s.promptMaxOutputTokens} store=false text.format=${OPENAI.STRUCTURED_OUTPUT_NAME} (strict) image detail=${s.promptImageDetail}`,
    `  2. Image call: images.edit model=${s.imageModel} image=[product, inspiration] size=${s.imageSize} quality=${s.imageQuality} n=${s.imageCount} background=${s.imageBackground} output_format=${s.imageOutputFormat}`,
    `  Template ${s.templateVersion}; SDK openai ${s.sdkVersion}; timeout=${s.timeoutMs} ms; retries=${s.maxRetries} (client and per request)`,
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

export function renderDryRun(plan: DryRunPlan): string {
  const { sample, settingsResult } = plan;
  const { seller } = sample;
  return [
    ...header(plan),
    '',
    'Images, in the order sent to both calls:',
    describeImage(1, 'product', sample.product),
    describeImage(2, 'inspiration', sample.inspiration),
    '',
    readinessLine(settingsResult),
    'Planned provider calls per run: prompt calls=1, image calls=1 (image call skipped if the prompt call fails)',
    ...callLines(settingsResult),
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
    '',
    'Ledger: not read or written in dry run.',
    '',
  ].join('\n');
}
