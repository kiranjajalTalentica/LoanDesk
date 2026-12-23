
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';

import { EmiInstallmentEntity } from '../../loan/emi-installment.entity';
import { MockDebitProviderService } from '../mock-debit-provider/mock-debit-provider.service';
import { EmiQueueService } from '../emi-queue/emi-queue.service';

interface EmiDebitJobData {
  emiId: string;
  amount: number;
  simulatedStatus?: 'SUCCESS' | 'BOUNCED' | 'TECH_FAIL';
}

@Processor('emi-debit')
export class EmiProcessor extends WorkerHost {
  constructor(
    @InjectRepository(EmiInstallmentEntity)
    private readonly emiRepository: Repository<EmiInstallmentEntity>,
    private readonly mockDebitProvider: MockDebitProviderService,
    private readonly configService: ConfigService,
    private readonly emiQueueService: EmiQueueService,
  ) {
    super();
  }

  async process(job: Job<EmiDebitJobData>): Promise<void> {
    const { emiId, amount, simulatedStatus } = job.data;

    console.log(`Processing EMI debit: ${emiId}`);

    const emi = await this.emiRepository.findOne({
      where: { id: emiId },
    });

    if (!emi) {
      throw new Error(`EMI installment not found: ${emiId}`);
    }

    if (emi.status === 'PAID') {
      console.log(`EMI ${emiId} is already PAID. Skipping debit.`);
      return;
    }

    const response = await this.mockDebitProvider.debit(
      emiId,
      amount,
      simulatedStatus ?? 'SUCCESS',
    );

    emi.attemptCount += 1;

    if (response.status === 'SUCCESS') {
      emi.status = 'PAID';
      emi.amountPaid = amount;
      emi.paidAt = new Date();
      emi.paymentReference = response.paymentReference ?? null;
      emi.lastPaymentError = null;

      await this.emiRepository.save(emi);

      console.log(`EMI ${emiId} marked as PAID`);
      return;
    }

    if (response.status === 'TECH_FAIL') {
      emi.lastPaymentError = response.message;

      const maxAttempts = job.opts.attempts ?? 1;
      const isFinalAttempt = job.attemptsMade + 1 >= maxAttempts;

      if (isFinalAttempt) {
        emi.status = 'FAILED';
      }

      await this.emiRepository.save(emi);

      console.error(
        `Technical failure for EMI ${emiId}. Attempt ${job.attemptsMade + 1}/${maxAttempts}`,
      );

      throw new Error(response.message);
    }

    if (response.status === 'BOUNCED') {
      emi.bounceCount += 1;

      const bounceCharge = Number(
        this.configService.get<number>('BOUNCE_CHARGE_AMOUNT') ?? 500,
      );

      emi.bounceCharge = Number(emi.bounceCharge) + bounceCharge;
      emi.lastPaymentError = response.message;

      if (emi.bounceCount <= 2) {
        await this.emiRepository.save(emi);

        console.log(
          `EMI ${emiId} bounced. Re-presenting payment (${emi.bounceCount}/2)`,
        );

        await this.emiQueueService.addDebitJob(
          emiId,
          amount,
          simulatedStatus ?? 'BOUNCED',
        );

        return;
      }

      emi.status = 'FAILED';
      await this.emiRepository.save(emi);

      console.log(
        `EMI ${emiId} marked FAILED after ${emi.bounceCount} bounces`,
      );
    }
  }
}
