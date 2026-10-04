import { z } from 'zod';

import { PREPARED_PROMPT_LIMITS } from '../../config';

/**
 * Model-facing schema for structured output. It carries no length keywords because strict
 * structured outputs may reject them; PreparedPromptSchema applies the bounds locally.
 */
export const PreparedPromptOutputSchema = z.object({
  generationPrompt: z
    .string()
    .describe('The complete image-generation prompt, in English.'),
  conceptSummary: z
    .string()
    .describe('One or two plain sentences describing the adapted concept.'),
  warnings: z
    .array(z.string())
    .describe('Short advisory notes for the seller; empty when none.'),
});

const notBlank = (value: string): boolean => value.trim().length > 0;

export const PreparedPromptSchema = z.strictObject({
  generationPrompt: z
    .string()
    .max(PREPARED_PROMPT_LIMITS.GENERATION_PROMPT_MAX)
    .refine(notBlank, 'generationPrompt is empty'),
  conceptSummary: z.string().max(PREPARED_PROMPT_LIMITS.CONCEPT_SUMMARY_MAX),
  warnings: z
    .array(z.string().max(PREPARED_PROMPT_LIMITS.WARNING_MAX))
    .max(PREPARED_PROMPT_LIMITS.WARNINGS_MAX_ITEMS),
});

export type PreparedPrompt = z.infer<typeof PreparedPromptSchema>;
