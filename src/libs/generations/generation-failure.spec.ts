import { OpenAICallError } from '../openai/errors/openai-call.error';
import { GenerationStorageError } from './errors/generation-storage.error';
import {
  failedCallRequestId,
  interruptedFailure,
  toGenerationFailure,
} from './generation-failure';

function callError(
  stage: 'prompt' | 'image',
  mayChargeAgain: boolean,
): OpenAICallError {
  return new OpenAICallError({
    stage,
    kind: 'timeout',
    message: 'Image generation failed: timeout.',
    outcomeUnknown: true,
    mayChargeAgain,
    requestId: 'req_1',
  });
}

describe('toGenerationFailure', () => {
  it('maps provider errors to their stage and keeps the safe flags', () => {
    expect(
      toGenerationFailure(callError('image', true), {
        stage: 'generating_image',
        billed: true,
      }),
    ).toEqual({
      stage: 'generating_image',
      kind: 'timeout',
      outcomeUnknown: true,
      mayChargeAgain: true,
      message: 'Image generation failed: timeout.',
    });
    expect(
      toGenerationFailure(callError('prompt', false), {
        stage: 'preparing_prompt',
        billed: false,
      }),
    ).toMatchObject({
      stage: 'preparing_prompt',
      mayChargeAgain: false,
    });
  });

  it('maps local failures to storage at the current stage', () => {
    expect(
      toGenerationFailure(new GenerationStorageError('Saving failed.'), {
        stage: 'saving_result',
        billed: true,
      }),
    ).toEqual({
      stage: 'saving_result',
      kind: 'storage',
      outcomeUnknown: false,
      mayChargeAgain: true,
      message: 'Saving failed.',
    });
    expect(
      toGenerationFailure(new GenerationStorageError('Read failed.'), {
        stage: 'preparing_prompt',
        billed: false,
      }),
    ).toMatchObject({ kind: 'storage', mayChargeAgain: false });
  });

  it('hides unexpected error text', () => {
    const failure = toGenerationFailure(new Error('secret detail'), {
      stage: 'generating_image',
      billed: true,
    });
    expect(failure).toEqual({
      stage: 'generating_image',
      kind: 'unknown',
      outcomeUnknown: false,
      mayChargeAgain: true,
      message: 'The request failed on the server.',
    });
  });

  it('describes interruption and failed request ids', () => {
    expect(interruptedFailure('saving_result')).toMatchObject({
      stage: 'saving_result',
      outcomeUnknown: true,
      mayChargeAgain: true,
    });
    expect(failedCallRequestId(callError('image', true))).toEqual({
      stage: 'image',
      requestId: 'req_1',
    });
    expect(failedCallRequestId(new Error('x'))).toBeNull();
  });
});
