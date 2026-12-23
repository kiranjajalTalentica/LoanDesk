
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { DebitStatus } from '../mock-debit-provider/mock-debit-provider.service';

@Injectable()
export class EmiQueueService {
  constructor(
    @InjectQueue('emi-debit')
    private readonly emiQueue: Queue,
  ) {}

  async addDebitJob(
    emiId: string,
    amount: number,
    simulatedStatus: DebitStatus = 'SUCCESS',
  ): Promise<void> {
    await this.emiQueue.add(
      'present-debit',
        {
          emiId,
          amount,
          simulatedStatus,
        },
        {
        jobId: `emi-${emiId}-${Date.now()}`,
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 5000,
        },
      },
    );

    console.log(`EMI debit job queued for EMI: ${emiId}`);
  }
}
