import dotenv from 'dotenv';

import { DataSource } from 'typeorm';
import { BorrowerEntity } from '../borrower/borrower.entity'
import { LoanApplicationEntity } from '../loan/loan-application.entity';
import { LoanEntity } from '../loan/loan.entity';
import { EmiInstallmentEntity } from '../loan/emi-installment.entity';
import { MandateEntity } from '../mandate/mandate.entity';
import { WebhookEventEntity } from '../webhook/webhook-event.entity';
import { AuditLogEntity } from '../audit/audit-log.entity';
import { KycEntity } from '../kyc/kyc.entity';

dotenv.config();
export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,

  entities: [
    BorrowerEntity,
    LoanApplicationEntity,
    LoanEntity,
    EmiInstallmentEntity,
    MandateEntity,
    WebhookEventEntity,
    AuditLogEntity,
    KycEntity
  ],

  migrations: ['src/database/migrations/*{.ts,.js}'],
  synchronize: false,
});
