import { Module } from '@nestjs/common';
import { BorrowerController } from './borrower.controller.js';
import { BorrowerService } from './borrower.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BorrowerEntity } from './borrower.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([BorrowerEntity])],
  controllers: [BorrowerController],
  providers: [BorrowerService],
  exports: [BorrowerService],
})
export class BorrowerModule {}
