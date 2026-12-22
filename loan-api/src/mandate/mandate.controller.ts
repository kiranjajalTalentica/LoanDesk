import { Body, Controller, Post, UseInterceptors } from '@nestjs/common';
import { MandateService } from './mandate.service.js';
import { RegisterMandateDto } from './dto/register-mandate.dto.js';
import { IdempotencyInterceptor } from '../common/interceptors/idempotency.interceptor.js';

@Controller('mandates')
export class MandateController {
  constructor(private readonly mandateService: MandateService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @Post()
  async registerMandate(@Body() dto: RegisterMandateDto) {
    return this.mandateService.registerMandate(dto);
  }
}