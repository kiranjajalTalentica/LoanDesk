
import { Injectable } from '@nestjs/common';

export type DebitStatus = 'SUCCESS' | 'BOUNCED' | 'TECH_FAIL';

export interface DebitResponse {
  status: DebitStatus;
  paymentReference?: string;
  message: string;
}

@Injectable()
export class MockDebitProviderService {
  async debit(
    emiId: string,
    amount: number,
    simulatedStatus: DebitStatus = 'SUCCESS',
  ): Promise<DebitResponse> {
    console.log(
      `Mock debit provider called for EMI ${emiId}, amount ${amount}`,
    );

    // Simulate external provider processing delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    switch (simulatedStatus) {
      case 'SUCCESS':
        return {
          status: 'SUCCESS',
          paymentReference: `PAY-${Date.now()}`,
          message: 'EMI debit successful',
        };

      case 'BOUNCED':
        return {
          status: 'BOUNCED',
          message: 'Insufficient funds',
        };

      case 'TECH_FAIL':
        return {
          status: 'TECH_FAIL',
          message: 'Payment provider temporarily unavailable',
        };
    }
  }
}
