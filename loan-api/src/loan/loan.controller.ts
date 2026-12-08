import { Body, Controller, Get, Post, Param } from '@nestjs/common';
import { LoanService } from './loan.service.js';

@Controller('loan')
export class LoanController {
    constructor(private readonly loanService: LoanService) {}
    
    @Post()
    createLoanApplication(@Body() body: {borrowerId: string, loanAmount: number, tenure: number}) {
        return this.loanService.createLoanApplication(body.borrowerId, body.loanAmount, body.tenure);
    }

    @Get(':id')
    getLoanApplication(@Param('id') id: string) {
        return this.loanService.getLoanApplicationById(id);
    }

    @Get()
    getAllLoanApplications() {
        return this.loanService.getAllLoanApplications();
    }

    @Get(':id/schedule')
    getLoanSchedule(@Param('id') id: string) {
        return this.loanService.getLoanSchedule(id);
    }
}
