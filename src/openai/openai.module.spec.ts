import { Test } from '@nestjs/testing';

import { loadOpenAIConfig } from '../libs/openai/openai-config';
import { OpenAIModule } from './openai.module';
import { OpenAIService } from './openai.service';

describe('OpenAIModule', () => {
  it('boots without OpenAI settings and exposes a not-ready service', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        OpenAIModule.forRoot({ config: loadOpenAIConfig({}), client: null }),
      ],
    }).compile();

    const service = moduleRef.get(OpenAIService);
    expect(service.getReadiness()).toEqual({
      ready: false,
      missing: ['OPENAI_API_KEY', 'OPENAI_PROMPT_MODEL', 'OPENAI_IMAGE_MODEL'],
      invalid: [],
    });
    await moduleRef.close();
  });
});
