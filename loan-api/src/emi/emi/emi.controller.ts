import { Body, Controller, Post, Get, Header } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';

import { EmiQueueService } from '../emi-queue/emi-queue.service';
import { DebitStatus } from '../mock-debit-provider/mock-debit-provider.service';
import { EmiSchedulerService } from '../emi-scheduler/emi-scheduler.service';
import { EmiInstallmentEntity } from '../../loan/emi-installment.entity';

@Controller('emi')
export class EmiController {
  constructor(
    private readonly emiQueueService: EmiQueueService,
    private readonly emiSchedulerService: EmiSchedulerService,

    @InjectRepository(EmiInstallmentEntity)
    private readonly emiRepository: Repository<EmiInstallmentEntity>,
  ) {}

  @Post('test-queue')
  async testQueue(
    @Body()
    body: {
      emiId: string;
      amount: number;
      simulatedStatus?: DebitStatus;
    },
  ) {
    await this.emiQueueService.addDebitJob(
      body.emiId,
      body.amount,
      body.simulatedStatus,
    );

    return {
      message: 'EMI debit job queued successfully',
      emiId: body.emiId,
      simulatedStatus: body.simulatedStatus ?? 'SUCCESS',
    };
  }

  @Post('test-scheduler')
  async testScheduler(@Body() body: { dueDate?: string }) {
    await this.emiSchedulerService.scheduleUpcomingEmiDebits(
      body.dueDate,
    );

    return {
      message: 'EMI scheduler executed successfully',
      dueDate: body.dueDate ?? 'Two days from today',
    };
  }

  @Get('bounce-report')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header(
    'Content-Disposition',
    'attachment; filename="emi-bounce-report.csv"',
  )
  async downloadBounceReport(): Promise<string> {
    const bouncedEmis = await this.emiRepository.find({
      where: {
        bounceCount: MoreThan(0),
      },
      relations: {
        loan: true,
      },
      order: {
        dueDate: 'ASC',
      },
    });

    const headers = [
      'EMI ID',
      'Loan ID',
      'Due Date',
      'EMI Amount',
      'Status',
      'Bounce Count',
      'Bounce Charge',
      'Last Payment Error',
    ];

    const rows = bouncedEmis.map((emi) => [
      emi.id,
      emi.loan?.id ?? '',
      emi.dueDate,
      emi.totalAmount,
      emi.status,
      emi.bounceCount,
      emi.bounceCharge,
      emi.lastPaymentError ?? '',
    ]);

    const escapeCsvValue = (value: unknown): string => {
      const text = String(value ?? '');
      return `"${text.replace(/"/g, '""')}"`;
    };

    return [
      headers.map(escapeCsvValue).join(','),
      ...rows.map((row) => row.map(escapeCsvValue).join(',')),
    ].join('\n');
  }
}