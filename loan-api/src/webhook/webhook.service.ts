
import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { WebhookEventEntity } from './webhook-event.entity.js';
import { MandateEntity } from '../mandate/mandate.entity.js';
import { KycService } from '../kyc/kyc.service.js';

interface ProviderWebhookPayload {
  event: string;
  requestId: string;
  type: 'KYC' | 'MANDATE';
  borrowerId: string;
  status: 'SUCCESS' | 'FAILED';
  timestamp: string;
  umrn?: string;
}

@Injectable()
export class WebhookService {
  constructor(
    private readonly configService: ConfigService,
    private readonly kycService: KycService,

    @InjectRepository(WebhookEventEntity)
    private readonly webhookRepository: Repository<WebhookEventEntity>,

    @InjectRepository(MandateEntity)
    private readonly mandateRepository: Repository<MandateEntity>,
  ) {}

  // ------------------------------------------
  // Verify webhook signature
  // ------------------------------------------

  verifySignature(
    rawBody: Buffer,
    receivedSignature: string | undefined,
  ): void {
    const secret = this.configService.get<string>('WEBHOOK_SECRET');

    if (!secret || !receivedSignature) {
      throw new UnauthorizedException(
        'Missing webhook signature',
      );
    }

    const expectedSignature = createHmac('sha256', secret)
      .update(rawBody)
      .digest();

    if (!/^[a-fA-F0-9]{64}$/.test(receivedSignature)) {
      throw new UnauthorizedException(
        'Invalid webhook signature',
      );
    }

    const receivedBuffer = Buffer.from(
      receivedSignature,
      'hex',
    );

    if (!timingSafeEqual(expectedSignature, receivedBuffer)) {
      throw new UnauthorizedException(
        'Invalid webhook signature',
      );
    }
  }

  // ------------------------------------------
  // Process provider webhook
  // ------------------------------------------

  async processProviderWebhook(
    payload: ProviderWebhookPayload,
  ) {
    if (payload.event !== 'REQUEST_COMPLETED') {
      throw new BadRequestException(
        'Unsupported webhook event',
      );
    }

    const existingEvent = await this.webhookRepository.findOne({
      where: { eventId: payload.requestId },
    });

    if (existingEvent?.status === 'PROCESSED') {
      return {
        message: 'Webhook already processed',
      };
    }

    const webhookEvent = existingEvent ??
      this.webhookRepository.create({
        provider: 'MOCK_PROVIDER',
        eventId: payload.requestId,
        eventType: payload.event,
        signatureVerified: true,
      });

    webhookEvent.payload = { ...payload };
    webhookEvent.status = 'RECEIVED';

    await this.webhookRepository.save(webhookEvent);

    // Route the event based on its type.
    if (payload.type === 'KYC') {
      await this.kycService.updateKycStatus(
        payload.requestId,
        payload.status,
      );
    } else if (payload.type === 'MANDATE') {
      await this.updateMandateStatus(payload);
    } else {
      throw new BadRequestException(
        'Unsupported provider request type',
      );
    }

    webhookEvent.status = 'PROCESSED';
    webhookEvent.processedAt = new Date();

    await this.webhookRepository.save(webhookEvent);

    return {
      message: `${payload.type} webhook processed successfully`,
    };
  }

  // ------------------------------------------
  // Update mandate status
  // ------------------------------------------

  private async updateMandateStatus(
    payload: ProviderWebhookPayload,
  ): Promise<void> {
    const mandate = await this.mandateRepository.findOne({
      where: {
        providerReference: payload.requestId,
      },
    });

    if (!mandate) {
      throw new NotFoundException(
        'Mandate not found for provider request',
      );
    }

    if (payload.status === 'SUCCESS' && !payload.umrn) {
      throw new BadRequestException(
        'UMRN is required for successful mandate authorization',
      );
    }

    if (payload.status === 'SUCCESS') {
      mandate.status = 'ACTIVE';
      mandate.umrn = payload.umrn!;
      mandate.activatedAt = new Date();
    } else {
      mandate.status = 'FAILED';
      mandate.umrn = null;
      mandate.activatedAt = null;
    }

    await this.mandateRepository.save(mandate);
  }
}
