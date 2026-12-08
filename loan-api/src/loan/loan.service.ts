import { Injectable, NotFoundException } from '@nestjs/common';
import { BorrowerService } from '../borrower/borrower.service.js';
import { generateAmortizationSchedule } from '../../../src/loan-calc/amortization';

export interface LoanApplication {
    loanApplicationId: string;
    borrowerId: string;
    borrowerName: string;
    loanAmount: number;
    tenure: number;
    status: string;
    annualInterestRate: number;
}

@Injectable()
export class LoanService {
    constructor(
        private readonly borrowerService: BorrowerService,
    ) {}

    private loanApplications: LoanApplication[] = [];


    createLoanApplication(borrowerId: string, loanAmount: number, tenure: number) {
        const borrower = this.borrowerService.findBorrowerById(borrowerId);

        if(!borrower) {
            throw new NotFoundException('Borrower not found');
        }

        const newLoanApplication: LoanApplication = {
            loanApplicationId: `Loan-${Date.now()}`,
            borrowerId: borrower.id,
            borrowerName: borrower.name,
            loanAmount,
            tenure,
            status: 'PENDING',
            annualInterestRate: 10.5,
        }

        this.loanApplications.push(newLoanApplication);

        return newLoanApplication;
    }

    getLoanApplicationById(loanApplicationId: string) {
        const loanApplication =this.loanApplications.find(loan => loan.loanApplicationId === loanApplicationId);

        if(!loanApplication) {
            throw new NotFoundException('Loan application not found');
        }

        return loanApplication;
    }

    getAllLoanApplications() {
        return this.loanApplications;
    }

    getLoanSchedule(id: string) {
        const loanApplication = this.getLoanApplicationById(id);

        const amortizationSchedule = generateAmortizationSchedule({
            principal: loanApplication.loanAmount,
            annualInterestRate: loanApplication.annualInterestRate,
            tenureMonths: loanApplication.tenure,
        });

        return amortizationSchedule;
    }
}

