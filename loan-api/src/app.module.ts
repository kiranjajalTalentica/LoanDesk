import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BorrowerModule } from './borrower/borrower.module.js';
import { LoanModule } from './loan/loan.module.js';
import { KycModule } from './kyc/kyc.module.js';
import { MandateModule } from './mandate/mandate.module.js';

@Module({
  imports: [BorrowerModule, LoanModule, KycModule, MandateModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
