import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MandateEntity } from './mandate.entity.js';
import { LoanEntity } from '../loan/loan.entity.js';
import { EmiInstallmentEntity } from '../loan/emi-installment.entity.js';

import {
  MandateAdapter,
  CreateMandateRequestInput,
} from './mandate.adapter.js';

import { RegisterMandateDto } from './dto/register-mandate.dto.js';

@Injectable()
export class MandateService {
  constructor(
  private readonly mandateAdapter: MandateAdapter,

  @InjectRepository(MandateEntity)
  private mandateRepository: Repository<MandateEntity>,

  @InjectRepository(LoanEntity)
  private loanRepository: Repository<LoanEntity>,

  @InjectRepository(EmiInstallmentEntity)
  private emiInstallmentRepository: Repository<EmiInstallmentEntity>,
) {}

  async registerMandate(dto: RegisterMandateDto) {
    const emiAmount = await this.validateMandateAmount(
      dto.loanId,
      dto.amount,
    );

    const loan = await this.loanRepository.findOne({
      where: { id: dto.loanId },
      relations: {
        application: {
          borrower: true,
        },
      },
    });

    if (!loan) {
      throw new NotFoundException('Loan not found');
    }

    const mandate = this.mandateRepository.create({
      loan,
      type: dto.type,
      status: 'PENDING',
      providerReference: null,
      activatedAt: null,
    });

    await this.mandateRepository.save(mandate);

    const providerInput: CreateMandateRequestInput = {
      borrowerId: loan.application.borrower.id,
      loanId: loan.id,
      accountNumber: dto.accountNumber,
      accountHolderName: dto.accountHolderName,
      ifscCode: dto.ifscCode,
      amount: dto.amount,
      type: dto.type,
    };

    try {
      let providerResponse;

      try {
        providerResponse =
          await this.mandateAdapter.createMandateRequest(providerInput);
      } catch (error) {
        mandate.status = 'FAILED_TECHNICAL';
        await this.mandateRepository.save(mandate);

        throw error;
      }

      mandate.providerReference = providerResponse.requestId;

      await this.mandateRepository.save(mandate);

      return {
        mandateId: mandate.id,
        status: mandate.status,
        emiAmount,
        authorizationUrl: providerResponse.authorizationUrl,
      };
    } catch (error) {
      mandate.status = 'FAILED_TECHNICAL';
      await this.mandateRepository.save(mandate);

      throw error;
    }
  }

  async getLoanEmi(loanId: string): Promise<number> {
    const loan = await this.loanRepository.findOne({
      where: { id: loanId },
    });

    if (!loan) {
      throw new NotFoundException('Loan not found');
    }

    const firstInstallment = await this.emiInstallmentRepository.findOne({
      where: {
        loan: { id: loanId },
        installmentNumber: 1,
      },
    });

    if (!firstInstallment) {
      throw new NotFoundException('EMI schedule not found for this loan');
    }

    return Number(firstInstallment.totalAmount);
  }

  async validateMandateAmount(
    loanId: string,
    mandateAmount: number,
  ): Promise<number> {
    if (!Number.isFinite(mandateAmount) || mandateAmount <= 0) {
      throw new BadRequestException('Mandate amount must be a positive number');
    }

    const emiAmount = await this.getLoanEmi(loanId);

    if (mandateAmount < emiAmount) {
      throw new BadRequestException(
        `Mandate amount (${mandateAmount}) cannot be less than monthly EMI (${emiAmount})`,
      );
    }

    return emiAmount;
  }
}