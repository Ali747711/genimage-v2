import { Controller, Get } from '@nestjs/common';

import type { PublicConfigView } from '../libs/types/public-config.types';
import { PublicConfigService } from './public-config.service';

@Controller('config')
export class PublicConfigController {
  constructor(private readonly publicConfig: PublicConfigService) {}

  @Get()
  get(): PublicConfigView {
    return this.publicConfig.getConfig();
  }
}
