
import {
  Body,
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseInterceptors,
  ParseIntPipe,
  DefaultValuePipe,
  Patch
} from '@nestjs/common';

import { LoanService } from './loan.service.js';
import { CreateLoanApplicationDto } from './dto/create-loan-application.dto';
import { Roles } from '../auth/decorators/roles/roles.decorator';
import { UserRole } from '../auth/enums/user-role.enum';
import { AuditInterceptor } from '../audit/interceptors/audit.interceptor';
import { IdempotencyInterceptor } from '../common/interceptors/idempotency.interceptor.js';

@Controller('loan')
export class LoanController {
  constructor(private readonly loanService: LoanService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @Post()
  createLoanApplication(@Body() body: CreateLoanApplicationDto) {
    return this.loanService.createLoanApplication(
      body.borrowerId,
      body.loanAmount,
      body.tenure,
    );
  }

  @Get(':loanApplicationId')
  getLoanApplication(
    @Param('loanApplicationId') loanApplicationId: string,
  ) {
    return this.loanService.getLoanApplicationById(loanApplicationId);
  }

  @Get()
  getAllLoanApplications(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(10), ParseIntPipe) pageSize: number,
  ) {
    return this.loanService.getAllLoanApplications(page, pageSize);
  }

  @Get(':loanApplicationId/schedule')
  getLoanSchedule(
    @Param('loanApplicationId') loanApplicationId: string,
  ) {
    return this.loanService.getLoanSchedule(loanApplicationId);
  }

  @Roles(UserRole.CREDIT)
  @UseInterceptors(AuditInterceptor, IdempotencyInterceptor)
  @Post(':loanApplicationId/approve')
  approveLoanApplication(
    @Param('loanApplicationId') loanApplicationId: string,
  ) {
      return this.loanService.approveLoan(loanApplicationId);
  }

  @Roles(UserRole.CREDIT)
  @UseInterceptors(AuditInterceptor)
  @Patch(':loanId/status')
  updateLoanStatus(
    @Param('loanId') loanId: string,
    @Body('status') status: 'ACTIVE' | 'CLOSED' | 'DEFAULTED',
  ) {
    return this.loanService.updateLoanStatus(loanId, status);
  }
}
