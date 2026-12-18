
import {
  Injectable,
  UnauthorizedException,
  BadRequestException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WebhookEventEntity } from './webhook-event.entity.js';
import { KycService } from '../kyc/kyc.service.js';

@Injectable()
export class WebhookService {
  constructor(
        private readonly configService: ConfigService,
        private readonly kycService: KycService,

        @InjectRepository(WebhookEventEntity)
        private readonly webhookRepository: Repository<WebhookEventEntity>,
    ) {}

  verifySignature(
    rawBody: Buffer,
    receivedSignature: string | undefined,
  ): void {
    const secret = this.configService.get<string>('WEBHOOK_SECRET');

    if (!secret || !receivedSignature) {
      throw new UnauthorizedException('Missing webhook signature');
    }

    const expectedSignature = createHmac('sha256', secret)
      .update(rawBody)
      .digest();

    if (!/^[a-fA-F0-9]{64}$/.test(receivedSignature)) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    const receivedBuffer = Buffer.from(receivedSignature, 'hex');

    if (!timingSafeEqual(expectedSignature, receivedBuffer)) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
  }

  async processKycWebhook(payload: {
    event: string;
    requestId: string;
    type: 'KYC' | 'MANDATE';
    borrowerId: string;
    status: 'SUCCESS' | 'FAILED';
    timestamp: string;
  }) {
    if (payload.event !== 'REQUEST_COMPLETED' || payload.type !== 'KYC') {
      throw new BadRequestException('Unsupported webhook event');
    }

    const existingEvent = await this.webhookRepository.findOne({
      where: { eventId: payload.requestId },
    });

    if (existingEvent?.status === 'PROCESSED') {
      return { message: 'Webhook already processed' };
    }

    const webhookEvent = this.webhookRepository.create({
      provider: 'MOCK_PROVIDER',
      eventId: payload.requestId,
      eventType: payload.event,
      payload,
      signatureVerified: true,
      status: 'RECEIVED',
    });

    await this.webhookRepository.save(webhookEvent);

    await this.kycService.updateKycStatus(
      payload.requestId,
      payload.status,
    );
    webhookEvent.status = 'PROCESSED';
    webhookEvent.processedAt = new Date();

    await this.webhookRepository.save(webhookEvent);

    return { message: 'KYC webhook processed successfully' };
  }
}
