
import {
  Controller,
  Post,
  Headers,
  Req,
  Body,
  HttpCode,
  HttpStatus,
  RawBodyRequest,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { WebhookService } from './webhook.service.js';
import { Public } from '../auth/decorators/public/public.decorator.js';

@Controller('webhooks')
export class WebhookController {
  constructor(
    private readonly webhookService: WebhookService,
  ) {}

  @Public()
  @Post('provider')
  @HttpCode(HttpStatus.OK)
  async receiveProviderWebhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-provider-signature') signature: string,
    @Body() payload: {
      event: string;
      requestId: string;
      type: 'KYC' | 'MANDATE';
      borrowerId: string;
      status: 'SUCCESS' | 'FAILED';
      timestamp: string;
    },
  ) {
    const rawBody = request.rawBody;

    if (!rawBody) {
      throw new UnauthorizedException('Raw request body is unavailable');
    }

    this.webhookService.verifySignature(rawBody, signature);

    return this.webhookService.processKycWebhook(payload);
  }
}
