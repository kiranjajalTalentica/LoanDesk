export interface LoanInput {
  principal: number;
  annualInterestRate: number;
  tenureMonths: number;
}

export interface EmiResult {
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
}

export interface AmortizationEntry {
  month: number;
  emi: number;
  principalPaid: number;
  interestPaid: number;
  remainingBalance: number;
}

export interface AmortizationResult {
  schedule: AmortizationEntry[];
  totalPrincipalPaid: number;
  totalInterestPaid: number;
  totalPayment: number;
}