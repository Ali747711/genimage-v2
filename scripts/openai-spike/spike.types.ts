import type { SellerInput } from '../../src/libs/dto/openai/seller-input.dto';
import type {
  ImageInspection,
  InputImage,
} from '../../src/libs/types/image.types';
import type {
  OpenAISettings,
  OpenAIStage,
  SafeOpenAIError,
} from '../../src/libs/types/openai.types';
import type { OpenAIService } from '../../src/openai/openai.service';
import type { LedgerEntry } from './spike-ledger';

/** auto: prompt call then image call. manual: owner-written prompt, image call only. */
export type SpikeMode = 'auto' | 'manual';

/** Provider calls per stage: ledger counts, caps or a run's planned calls. */
export type CallCounts = Readonly<Record<OpenAIStage, number>>;

interface SpikeArgsBase {
  readonly samplePath: string;
  readonly outDir: string;
  readonly label: string;
  readonly envFile: string;
  readonly manualPromptPath: string | null;
}

export interface DrySpikeArgs extends SpikeArgsBase {
  readonly live: false;
  readonly caps: null;
}

export interface LiveSpikeArgs extends SpikeArgsBase {
  readonly live: true;
  readonly caps: CallCounts;
}

export type SpikeArgs = DrySpikeArgs | LiveSpikeArgs;

/** Owner-written image prompt, sent verbatim. */
export interface ManualPrompt {
  readonly sourcePath: string;
  readonly text: string;
  /** JavaScript string length, the unit of the local limit check. */
  readonly length: number;
  /** SHA-256 (hex) of the UTF-8 text that is saved and sent. */
  readonly sha256: string;
}

export interface LoadedImage {
  readonly path: string;
  readonly input: InputImage;
  readonly inspection: ImageInspection;
}

export interface LoadedSample {
  readonly samplePath: string;
  readonly seller: SellerInput;
  readonly product: LoadedImage;
  readonly inspiration: LoadedImage;
}

export interface RunFolderWriter {
  readonly dir: string;
  writeJson(name: string, value: unknown): Promise<void>;
  writeText(name: string, text: string): Promise<void>;
  writeBytes(name: string, bytes: Buffer): Promise<void>;
}

export interface LiveRunContext {
  readonly runId: string;
  readonly label: string;
  readonly settings: OpenAISettings;
  readonly sample: LoadedSample;
}

export interface ManualRunContext extends LiveRunContext {
  readonly manualPrompt: ManualPrompt;
}

export interface LiveRunDeps {
  readonly service: Pick<OpenAIService, 'preparePrompt' | 'generateImage'>;
  readonly appendLedger: (entry: LedgerEntry) => Promise<void>;
  readonly folder: RunFolderWriter;
  readonly now: () => Date;
}

export interface CallRecord {
  /** not_applicable: the mode never makes this call (manual prompt → no prompt call). */
  readonly status: 'success' | 'failure' | 'skipped' | 'not_applicable';
  readonly model: string | null;
  readonly requestId: string | null;
  readonly durationMs: number | null;
  /** As returned by the API; null means unknown, not zero. */
  readonly usage: unknown;
  readonly error: SafeOpenAIError | null;
}

export interface OutputRecord {
  readonly file: string;
  readonly mimeType: string;
  readonly width: number;
  readonly height: number;
  readonly aspectRatio: number;
  readonly requestedSize: string;
  readonly matchesRequestedSize: boolean;
  readonly matchesRequestedFormat: boolean;
  readonly hasAlpha: boolean;
  readonly isOpaque: boolean;
  readonly byteLength: number;
}

interface RunRecordBase {
  readonly runId: string;
  readonly label: string;
  readonly status: 'completed' | 'failed';
  readonly startedAt: string;
  readonly finishedAt: string;
  readonly promptCall: CallRecord;
  readonly imageCall: CallRecord;
  readonly output: OutputRecord | null;
}

export interface AutoRunRecord extends RunRecordBase {
  readonly mode: 'auto';
  readonly templateVersion: string;
  readonly conceptSummary: string | null;
  readonly warnings: readonly string[];
}

export interface ManualPromptRecord {
  readonly sourceFile: string;
  readonly files: readonly string[];
  readonly length: number;
  readonly sha256: string;
  readonly sentVerbatim: true;
  /** The server copy section (PRD §6) is never appended to the owner's baseline prompt. */
  readonly copySectionAppended: false;
}

export interface ManualRunRecord extends RunRecordBase {
  readonly mode: 'manual';
  readonly manualPrompt: ManualPromptRecord;
}

export type RunRecord = AutoRunRecord | ManualRunRecord;
