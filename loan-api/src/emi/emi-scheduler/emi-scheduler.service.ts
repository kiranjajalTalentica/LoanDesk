
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { EmiInstallmentEntity } from '../../loan/emi-installment.entity';
import { MandateEntity } from '../../mandate/mandate.entity';
import { EmiQueueService } from '../emi-queue/emi-queue.service';

@Injectable()
export class EmiSchedulerService {
  private readonly logger = new Logger(EmiSchedulerService.name);

  constructor(
    @InjectRepository(EmiInstallmentEntity)
    private readonly emiRepository: Repository<EmiInstallmentEntity>,

    @InjectRepository(MandateEntity)
    private readonly mandateRepository: Repository<MandateEntity>,

    private readonly emiQueueService: EmiQueueService,
  ) {}

  @Cron('0 0 1 * * *', {
    timeZone: 'Asia/Kolkata',
  })
  async scheduleUpcomingEmiDebits(
    testDueDate?: string,
  ): Promise<void> {
    let dueDate: string;

    if (testDueDate) {
      dueDate = testDueDate;
    } else {
      const targetDate = new Date();

      targetDate.setDate(targetDate.getDate() + 2);

      dueDate = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(targetDate);
    }

    this.logger.log(`Checking EMIs due on ${dueDate}`);

    const upcomingEmis = await this.emiRepository
      .createQueryBuilder('emi')
      .innerJoinAndSelect('emi.loan', 'loan')
      .where('emi.status = :status', { status: 'PENDING' })
      .andWhere('emi.dueDate = :dueDate', { dueDate })
      .getMany();

    this.logger.log(
      `Found ${upcomingEmis.length} pending EMIs due on ${dueDate}`,
    );

    for (const emi of upcomingEmis) {
      const activeMandate = await this.mandateRepository.findOne({
        where: {
          loan: { id: emi.loan.id },
          status: 'ACTIVE',
        },
      });

      if (!activeMandate) {
        this.logger.warn(
          `No active mandate found for EMI ${emi.id}. Skipping.`,
        );
        continue;
      }

      await this.emiQueueService.addDebitJob(
        emi.id,
        Number(emi.totalAmount),
      );

      this.logger.log(`Debit job queued for EMI ${emi.id}`);
    }

    this.logger.log(
      `Finished scheduling ${upcomingEmis.length} upcoming EMIs`,
    );
  }
}
