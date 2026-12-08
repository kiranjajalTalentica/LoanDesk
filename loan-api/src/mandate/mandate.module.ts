import { Module } from '@nestjs/common';
import { MandateController } from './mandate.controller.js';
import { MandateService } from './mandate.service.js';

@Module({
  controllers: [MandateController],
  providers: [MandateService]
})
export class MandateModule {}
