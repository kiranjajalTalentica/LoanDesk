import { ConflictException } from '@nestjs/common';

export type LoanApplicationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED';

export type LoanStatus =
  | 'ACTIVE'
  | 'CLOSED'
  | 'DEFAULTED';

const applicationTransitions: Record<
  LoanApplicationStatus,
  LoanApplicationStatus[]
> = {
  PENDING: ['APPROVED', 'REJECTED'],
  APPROVED: [],
  REJECTED: [],
};

const loanTransitions: Record<LoanStatus, LoanStatus[]> = {
  ACTIVE: ['CLOSED', 'DEFAULTED'],
  CLOSED: [],
  DEFAULTED: [],
};

export function validateApplicationTransition(
  currentStatus: LoanApplicationStatus,
  nextStatus: LoanApplicationStatus,
): void {
  if (!applicationTransitions[currentStatus].includes(nextStatus)) {
    throw new ConflictException(
      `Invalid loan application transition: ${currentStatus} → ${nextStatus}`,
    );
  }
}

export function validateLoanTransition(
  currentStatus: LoanStatus,
  nextStatus: LoanStatus,
): void {
  if (!loanTransitions[currentStatus].includes(nextStatus)) {
    throw new ConflictException(
      `Invalid loan transition: ${currentStatus} → ${nextStatus}`,
    );
  }
}