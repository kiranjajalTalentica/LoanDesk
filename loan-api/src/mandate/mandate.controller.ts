import { Body, Controller, Post } from '@nestjs/common';
import { MandateService } from './mandate.service.js';
import { RegisterMandateDto } from './dto/register-mandate.dto.js';

@Controller('mandates')
export class MandateController {
  constructor(private readonly mandateService: MandateService) {}

  @Post()
  async registerMandate(@Body() dto: RegisterMandateDto) {
    return this.mandateService.registerMandate(dto);
  }
}