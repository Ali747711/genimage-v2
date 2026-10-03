import type { SellerInput } from '../../src/libs/dto/openai/seller-input.dto';
import type {
  ImageInspection,
  InputImage,
} from '../../src/libs/types/image.types';
import type { SafeOpenAIError } from '../../src/libs/types/openai.types';

export interface SpikeArgs {
  readonly samplePath: string;
  readonly outDir: string;
  readonly label: string;
  readonly live: boolean;
  readonly maxRuns: number | null;
  readonly envFile: string;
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

export interface CallRecord {
  readonly status: 'success' | 'failure' | 'skipped';
  readonly model: string;
  readonly requestId: string | null;
  readonly durationMs: number | null;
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

export interface RunRecord {
  readonly runId: string;
  readonly label: string;
  readonly status: 'completed' | 'failed';
  readonly startedAt: string;
  readonly finishedAt: string;
  readonly templateVersion: string;
  readonly promptCall: CallRecord;
  readonly imageCall: CallRecord;
  readonly conceptSummary: string | null;
  readonly warnings: readonly string[];
  readonly output: OutputRecord | null;
}
