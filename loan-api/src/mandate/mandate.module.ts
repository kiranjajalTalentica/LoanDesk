import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MandateController } from './mandate.controller.js';
import { MandateService } from './mandate.service.js';
import { MandateAdapter } from './mandate.adapter.js';

import { MandateEntity } from './mandate.entity.js';
import { LoanEntity } from '../loan/loan.entity.js';
import { EmiInstallmentEntity } from '../loan/emi-installment.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MandateEntity,
      LoanEntity,
      EmiInstallmentEntity,
    ]),
  ],
  controllers: [MandateController],
  providers: [MandateService, MandateAdapter],
  exports: [MandateService],
})
export class MandateModule {}