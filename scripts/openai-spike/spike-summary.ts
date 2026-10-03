import type { CallRecord, RunRecord } from './spike.types';

/** Console summary of a finished live run; run.json in the folder holds the full record. */

function usageText(usage: unknown): string {
  return usage === null || usage === undefined
    ? 'unknown'
    : JSON.stringify(usage);
}

function callLine(name: string, call: CallRecord): string {
  if (call.status === 'not_applicable') {
    return `  ${name} not applicable (manual prompt; no prompt-preparation call)`;
  }
  return `  ${name} ${call.status} requestId=${call.requestId ?? '-'} ${call.durationMs ?? '-'} ms usage=${usageText(call.usage)}`;
}

function manualLines(record: RunRecord): string[] {
  if (record.mode !== 'manual') {
    return [];
  }
  const m = record.manualPrompt;
  return [
    `  manual prompt: ${m.sourceFile} length=${m.length} sha256=${m.sha256} sent verbatim, no copy section appended`,
  ];
}

function resultLine(record: RunRecord): string {
  const { output } = record;
  return output
    ? `  output: ${output.file} ${output.mimeType} ${output.width}x${output.height} ratio=${output.aspectRatio} matchesRequestedSize=${output.matchesRequestedSize}`
    : `  error: ${JSON.stringify(record.promptCall.error ?? record.imageCall.error)}`;
}

export function renderRunSummary(record: RunRecord, dir: string): string {
  return [
    `Run ${record.runId} (${record.mode}): ${record.status}`,
    ...manualLines(record),
    callLine('prompt call:', record.promptCall),
    callLine('image call: ', record.imageCall),
    resultLine(record),
    `  folder: ${dir}`,
  ].join('\n');
}
