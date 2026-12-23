import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmiProcessor } from './emi.processor/emi.processor';

import { EmiInstallmentEntity } from '../loan/emi-installment.entity';
import { EmiQueueService } from './emi-queue/emi-queue.service';
import { EmiController } from './emi/emi.controller';
import { MockDebitProviderService } from './mock-debit-provider/mock-debit-provider.service';
import { EmiSchedulerService } from './emi-scheduler/emi-scheduler.service';
import { MandateEntity } from '../mandate/mandate.entity';

import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';

@Module({
  imports: [
    TypeOrmModule.forFeature([EmiInstallmentEntity, MandateEntity]),

    BullModule.registerQueue({
      name: 'emi-debit',
    }),

    BullBoardModule.forFeature({
        name: 'emi-debit',
        adapter: BullMQAdapter,
    }),
  ],
  providers: [EmiProcessor, EmiQueueService, MockDebitProviderService, EmiSchedulerService],
  controllers: [EmiController],
})
export class EmiModule {}
