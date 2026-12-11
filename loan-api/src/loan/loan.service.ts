import { Injectable, NotFoundException } from '@nestjs/common';
import { BorrowerService } from '../borrower/borrower.service.js';
import { generateAmortizationSchedule } from '../../../src/loan-calc/amortization';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LoanApplicationEntity } from './loan-application.entity';
import { DataSource } from 'typeorm';
import { LoanEntity } from './loan.entity';
import { EmiInstallmentEntity } from './emi-installment.entity';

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
        @InjectRepository(LoanApplicationEntity)
        private readonly loanApplicationRepository: Repository<LoanApplicationEntity>,

        private readonly dataSource: DataSource,
    ) {}

    async createLoanApplication(
        borrowerId: string,
        loanAmount: number,
        tenure: number,
    ): Promise<LoanApplicationEntity> {

        const borrower = await this.borrowerService.findBorrowerById(borrowerId);

        if (!borrower) {
            throw new NotFoundException('Borrower not found');
        }

        const loanApplication = this.loanApplicationRepository.create({
            borrower,
            loanAmount,
            tenure,
            status: 'PENDING',
            annualInterestRate: 10.5,
        });

        return await this.loanApplicationRepository.save(loanApplication);
    }

    async getLoanApplicationById(
        loanApplicationId: string,
    ): Promise<LoanApplicationEntity> {
        const loanApplication = await this.loanApplicationRepository.findOne({
            where: { loanApplicationId },
            relations: {
                borrower: true,
            },
        });

        if (!loanApplication) {
            throw new NotFoundException('Loan application not found');
        }

        return loanApplication;
    }

    getAllLoanApplications(): Promise<LoanApplicationEntity[]> {
        return this.loanApplicationRepository.find();
    }

    async getLoanSchedule(id: string) {
        const loanApplication = await this.getLoanApplicationById(id);

        const amortizationSchedule = generateAmortizationSchedule({
            principal: Number(loanApplication.loanAmount),
            annualInterestRate: Number(loanApplication.annualInterestRate),
            tenureMonths: loanApplication.tenure,
        });

        return amortizationSchedule;
    }

    async approveLoan(loanApplicationId: string) {
        return this.dataSource.transaction(async (manager) => {
            const application = await manager
                .getRepository(LoanApplicationEntity)
                .findOne({ where: { loanApplicationId } });

            if (!application) {
                throw new NotFoundException('Loan application not found');
            }

            if (application.status !== 'PENDING') {
                throw new Error('Only pending applications can be approved');
            }

            const loanRepository = manager.getRepository(LoanEntity);

            const loan = loanRepository.create({
                application,
                principalAmount: Number(application.loanAmount),
                tenure: application.tenure,
                interestRate: Number(application.annualInterestRate),
                outstandingBalance: Number(application.loanAmount),
                status: 'ACTIVE',
            });

            const savedLoan = await loanRepository.save(loan);

            const schedule = generateAmortizationSchedule({
                principal: Number(application.loanAmount),
                annualInterestRate: Number(application.annualInterestRate),
                tenureMonths: application.tenure,
            });

            const installmentRepository = manager.getRepository(EmiInstallmentEntity);

            const installments = schedule.schedule.map((entry) => {
                const dueDate = new Date();
                dueDate.setDate(1);
                dueDate.setMonth(dueDate.getMonth() + entry.month);

                return installmentRepository.create({
                    loan: savedLoan,
                    installmentNumber: entry.month,
                    dueDate,
                    principalAmount: entry.principalPaid,
                    interestAmount: entry.interestPaid,
                    totalAmount: entry.emi,
                    amountPaid: 0,
                    status: 'PENDING',
                });
            });

            const savedInstallments = await installmentRepository.save(installments);

            application.status = 'APPROVED';
            await manager.getRepository(LoanApplicationEntity).save(application);

            return {
                loan: {
                    ...savedLoan,
                    application,
                },
                installments: savedInstallments,
            };
        });
    }
}

