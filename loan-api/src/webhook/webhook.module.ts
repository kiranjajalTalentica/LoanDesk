
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { WebhookEventEntity } from './webhook-event.entity.js';
import { KycModule } from '../kyc/kyc.module.js';
import { WebhookController } from './webhook.controller.js';
import { WebhookService } from './webhook.service.js';
import { MandateEntity } from '../mandate/mandate.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([WebhookEventEntity, MandateEntity]),
    KycModule,
  ],
  controllers: [WebhookController],
  providers: [WebhookService],
})
export class WebhookModule {}
