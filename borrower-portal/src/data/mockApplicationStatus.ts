export interface LoanApplication {
  applicationId: string;
  borrowerName: string;
  loanAmount: number;
  tenure: number;
  monthlyEmi: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export const mockApplication: LoanApplication = {
  applicationId: 'LOAN-2026-001',
  borrowerName: 'Kiran Rathod',
  loanAmount: 500000,
  tenure: 36,
  monthlyEmi: 16250,
  status: 'PENDING',
};