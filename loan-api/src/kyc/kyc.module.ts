import { Module } from '@nestjs/common';
import { KycController } from './kyc.controller.js';
import { KycService } from './kyc.service.js';
import { KycAdapter } from './kyc.adapter.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KycEntity } from './kyc.entity.js';
@Module({
  imports: [TypeOrmModule.forFeature([KycEntity])],
  controllers: [KycController],
  providers: [KycService, KycAdapter],
  exports: [KycService],
})
export class KycModule {}