import { Body, Controller, Get, Post, Param } from '@nestjs/common';
import { LoanService } from './loan.service.js';
import { CreateLoanApplicationDto } from './dto/create-loan-application.dto';

@Controller('loan')
export class LoanController {
    constructor(private readonly loanService: LoanService) {}
    
    @Post()
    createLoanApplication(@Body() body: CreateLoanApplicationDto) {
        return this.loanService.createLoanApplication(body.borrowerId, body.loanAmount, body.tenure);
    }

    @Get(':loanApplicationId')
    getLoanApplication(@Param('loanApplicationId') loanApplicationId: string) {
        return this.loanService.getLoanApplicationById(loanApplicationId);
    }

    @Get()
    getAllLoanApplications() {
        return this.loanService.getAllLoanApplications();
    }

    @Get(':loanApplicationId/schedule')
    getLoanSchedule(@Param('loanApplicationId') loanApplicationId: string) {
        return this.loanService.getLoanSchedule(loanApplicationId);
    }

    @Post(':loanApplicationId/approve')
    approveLoanApplication(@Param('loanApplicationId') loanApplicationId: string) {
        return this.loanService.approveLoan((loanApplicationId))
    }
}
