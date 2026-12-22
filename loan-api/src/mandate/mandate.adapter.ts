import { ConfigService } from '@nestjs/config';
import {
  Injectable,
  BadGatewayException,
  GatewayTimeoutException,
  ServiceUnavailableException,
} from '@nestjs/common';

export interface CreateMandateRequestInput {
  borrowerId: string;
  loanId: string;
  accountNumber: string;
  accountHolderName: string;
  ifscCode: string;
  amount: number;
  type: 'ENACH' | 'UPI_AUTOPAY';
}

export interface MandateProviderResponse {
  requestId: string;
  type: 'MANDATE';
  status: 'PENDING';
  authorizationUrl: string;
  message: string;
}

@Injectable()
export class MandateAdapter {
  private readonly providerUrl: string;

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.get<string>('MANDATE_PROVIDER_URL');

    if (!url) {
      throw new Error('MANDATE_PROVIDER_URL is not configured');
    }

    this.providerUrl = url;
  }

  private readonly timeoutMs = 5000;
private readonly maxRetries = 2;

async createMandateRequest(
  input: CreateMandateRequestInput,
): Promise<MandateProviderResponse> {
  for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      this.timeoutMs,
    );

    try {
      const response = await fetch(
        `${this.providerUrl}/mandates`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(input),
          signal: controller.signal,
        },
      );

      if (response.ok) {
        return await response.json() as MandateProviderResponse;
      }

      if (response.status >= 500) {
        if (attempt === this.maxRetries) {
          throw new ServiceUnavailableException(
            'Mandate provider returned a server error after retries',
          );
        }

        continue;
      }

      throw new BadGatewayException(
        `Mandate provider rejected request: HTTP ${response.status}`,
      );
    } catch (error) {
      if (
        error instanceof BadGatewayException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }

      if (attempt === this.maxRetries) {
        if (error instanceof Error && error.name === 'AbortError') {
          throw new GatewayTimeoutException(
            'Mandate provider timed out after retries',
          );
        }

        throw new ServiceUnavailableException(
          'Mandate provider is unavailable after retries',
        );
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new ServiceUnavailableException(
    'Unable to reach mandate provider',
  );
}
}