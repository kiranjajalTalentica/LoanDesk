import { Module } from '@nestjs/common';
import { LoanController } from './loan.controller.js';
import { LoanService } from './loan.service.js';
import { BorrowerModule } from '../borrower/borrower.module.js';

@Module({
  controllers: [LoanController],
  providers: [LoanService],
  imports: [BorrowerModule],
})
export class LoanModule {}
