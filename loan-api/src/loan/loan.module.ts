import { Module } from '@nestjs/common';
import { LoanController } from './loan.controller';
import { LoanService } from './loan.service';
import { BorrowerModule } from '../borrower/borrower.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoanApplicationEntity } from './loan-application.entity';
import { EmiInstallmentEntity } from './emi-installment.entity';
import { LoanEntity } from './loan.entity'
import { AuditModule } from '../audit/audit.module';
import { IdempotencyInterceptor } from '../common/interceptors/idempotency.interceptor';

@Module({
  controllers: [LoanController],
  providers: [LoanService, IdempotencyInterceptor],
  imports: [
    BorrowerModule,
    TypeOrmModule.forFeature([LoanApplicationEntity]),
    TypeOrmModule.forFeature([EmiInstallmentEntity]),
    TypeOrmModule.forFeature([LoanEntity]),
    AuditModule
  ],
})
export class LoanModule {}
