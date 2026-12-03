import { AmortizationEntry, AmortizationResult, LoanInput } from './types';
import { calculateEmi } from './emi';


export function generateAmortizationSchedule(
  input: LoanInput,
): AmortizationResult {
  const emiResult = calculateEmi(input);

  let remainingBalance = input.principal;

  let totalPrincipalPaid = 0;
  let totalInterestPaid = 0;
  let totalPayment = 0;

  const schedule: AmortizationEntry[] = [];

  const monthlyRate = input.annualInterestRate / 12 / 100;

  for (let month = 1; month <= input.tenureMonths; month++) {
    const interestPaid = Math.round(remainingBalance * monthlyRate * 100) / 100;

    let principalPaid = emiResult.monthlyEmi - interestPaid;
    let emi = emiResult.monthlyEmi;

    if (month === input.tenureMonths) {
      principalPaid = remainingBalance;
      emi = principalPaid + interestPaid;
    }

    principalPaid = Math.round(principalPaid * 100) / 100;

    remainingBalance = Math.max(
      0,
      Math.round((remainingBalance - principalPaid) * 100) / 100,
    );

    totalPrincipalPaid = Math.round((totalPrincipalPaid + principalPaid) * 100) / 100;
    totalInterestPaid = Math.round((totalInterestPaid + interestPaid) * 100) / 100;
    totalPayment = Math.round((totalPayment + emi) * 100) / 100;

    schedule.push({
      month,
      emi,
      principalPaid,
      interestPaid,
      remainingBalance,
    });
  }

  return {
    schedule,
    totalPrincipalPaid,
    totalInterestPaid,
    totalPayment,
  };
}
