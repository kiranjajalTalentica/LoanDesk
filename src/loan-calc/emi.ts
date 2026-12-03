
import type { EmiResult, LoanInput } from './types';

/*for understanding, the formula to calculate emi is -
emi = p * r * (1 + r)^n)
      --------------------
        ((1 + r)^n - 1)
*/
export function calculateEmi(input: LoanInput): EmiResult {
  const { principal, annualInterestRate, tenureMonths } = input;

  const monthlyRate = annualInterestRate / 12 / 100;

  let monthlyEmi: number;

  if (monthlyRate === 0) {
    monthlyEmi = principal / tenureMonths;
  } else {
    const rateFactor = Math.pow(1 + monthlyRate, tenureMonths);

    monthlyEmi =
      (principal * monthlyRate * rateFactor) / (rateFactor - 1);
  }

  monthlyEmi = Math.round(monthlyEmi * 100) / 100;

  const totalPayment = Math.round(monthlyEmi * tenureMonths * 100) / 100;

  const totalInterest =
    Math.round((totalPayment - principal) * 100) / 100;

  return {
    monthlyEmi,
    totalInterest,
    totalPayment,
  };
}
