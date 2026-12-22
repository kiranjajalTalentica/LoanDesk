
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
  eventId: string;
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

  async processProviderWebhook(
    payload: ProviderWebhookPayload,
  ) {
    if (payload.event !== 'REQUEST_COMPLETED') {
      throw new BadRequestException(
        'Unsupported webhook event',
      );
    }

    if (payload.type !== 'KYC' && payload.type !== 'MANDATE') {
      throw new BadRequestException(
        'Unsupported provider request type',
      );
    }

    if (!payload.eventId?.trim()) {
      throw new BadRequestException(
        'Webhook event ID is required',
      );
    }

    const provider = 'MOCK_PROVIDER';
    const eventId = payload.eventId;

    const insertResult = await this.webhookRepository
      .createQueryBuilder()
      .insert()
      .into(WebhookEventEntity)
      .values({
        provider,
        eventId,
        eventType: payload.event,
        payload: { ...payload },
        signatureVerified: true,
        status: 'PROCESSING',
      })
      .orIgnore()
      .returning(['id'])
      .execute();

    let shouldProcess = insertResult.raw.length > 0;
    let webhookEvent: WebhookEventEntity;

    if (shouldProcess) {
      webhookEvent = await this.webhookRepository.findOneByOrFail({
        id: insertResult.raw[0].id,
      });
    } else {
      const existingEvent = await this.webhookRepository.findOne({
        where: { provider, eventId },
      });

      if (!existingEvent) {
        throw new BadRequestException(
          'Could not retrieve webhook event',
        );
      }

      if (existingEvent.status === 'PROCESSED') {
        return {
          message: 'Webhook already processed',
        };
      }

      if (existingEvent.status === 'PROCESSING') {
        return {
          message: 'Webhook is already being processed',
        };
      }

      const retryResult = await this.webhookRepository.update(
        {
          id: existingEvent.id,
          status: 'FAILED',
        },
        {
          status: 'PROCESSING',
          payload: { ...payload },
        },
      );

      shouldProcess = (retryResult.affected ?? 0) > 0;

      if (!shouldProcess) {
        return {
          message: 'Webhook is already being processed',
        };
      }

      webhookEvent = existingEvent;
    }

    try {
      if (payload.type === 'KYC') {
        await this.kycService.updateKycStatus(
          payload.requestId,
          payload.status,
        );
      } else {
        await this.updateMandateStatus(payload);
      }

      await this.webhookRepository.update(
        { id: webhookEvent.id },
        {
          status: 'PROCESSED',
          processedAt: new Date(),
        },
      );

      return {
        message: `${payload.type} webhook processed successfully`,
      };
    } catch (error) {
      await this.webhookRepository.update(
        { id: webhookEvent.id },
        { status: 'FAILED' },
      );

      throw error;
    }
  }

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

    const incomingEventDate = new Date(payload.timestamp);

    if (Number.isNaN(incomingEventDate.getTime())) {
      throw new BadRequestException(
        'Invalid webhook timestamp',
      );
    }

    if (
      mandate.lastProviderEventAt &&
      incomingEventDate.getTime() <=
        mandate.lastProviderEventAt.getTime()
    ) {
      console.log(
        `Ignoring stale mandate event: ${payload.eventId}`,
      );

      return;
    }

    if (payload.status === 'SUCCESS') {
      mandate.status = 'ACTIVE';
      mandate.umrn = payload.umrn!;
      mandate.activatedAt = incomingEventDate;
    } else {
      mandate.status = 'FAILED';
      mandate.umrn = null;
      mandate.activatedAt = null;
    }

    mandate.lastProviderEventAt = incomingEventDate;

    await this.mandateRepository.save(mandate);
  }
}
