import { Controller, Post, Body } from '@nestjs/common';
import { KycService } from './kyc.service';
import { CreateKycRequestInput } from './kyc.adapter'

@Controller('kyc')
export class KycController {
  constructor(private readonly kycService: KycService) {}

  @Post()
  initiateKyc(@Body() body: CreateKycRequestInput) {
    return this.kycService.initiateKyc(body);
  }
}
