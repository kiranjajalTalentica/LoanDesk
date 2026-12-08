import { Module } from '@nestjs/common';
import { BorrowerController } from './borrower.controller.js';
import { BorrowerService } from './borrower.service.js';

@Module({
  controllers: [BorrowerController],
  providers: [BorrowerService],
  exports: [BorrowerService],
})
export class BorrowerModule {}
