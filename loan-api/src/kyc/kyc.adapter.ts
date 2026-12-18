
import {
  Injectable,
  BadGatewayException,
  GatewayTimeoutException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface CreateKycRequestInput {
  borrowerId: string;
  name: string;
  documentType: 'PAN' | 'AADHAAR';
}

export interface KycProviderResponse {
  requestId: string;
  type: 'KYC';
  status: 'PENDING';
  message: string;
}

@Injectable()
export class KycAdapter {
  private readonly providerUrl: string;
  constructor(private readonly configService: ConfigService) {
    const url = this.configService.get<string>('KYC_PROVIDER_URL');

    if (!url) {
      throw new Error('KYC_PROVIDER_URL is not configured');
    }

    this.providerUrl = url;
  }

  private readonly timeoutMs = 5000;
  private readonly maxRetries = 2;

  async createKycRequest(
  input: CreateKycRequestInput,
): Promise<KycProviderResponse> {
  for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      this.timeoutMs,
    );

    try {
      const response = await fetch(
        `${this.providerUrl}/kyc/requests`,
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
        return await response.json() as KycProviderResponse;
      }

      if (response.status >= 500) {
        if (attempt === this.maxRetries) {
          throw new ServiceUnavailableException(
            'KYC provider returned a server error after retries',
          );
        }

        continue;
      }

      throw new BadGatewayException(
        `KYC provider rejected request: HTTP ${response.status}`,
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
            'KYC provider timed out after retries',
          );
        }

        throw new ServiceUnavailableException(
          'KYC provider is unavailable after retries',
        );
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new ServiceUnavailableException(
    'Unable to reach KYC provider',
  );
}
}
