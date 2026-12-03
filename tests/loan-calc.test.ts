import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateEmi,
  generateAmortizationSchedule,
} from '../src/loan-calc';

test('should calculate EMI correctly', () => {
  const result = calculateEmi({
    principal: 100000,
    annualInterestRate: 12,
    tenureMonths: 12,
  });

  assert.equal(result.monthlyEmi, 8884.88);
  assert.equal(result.totalInterest, 6618.56);
  assert.equal(result.totalPayment, 106618.56);
});

test('should calculate EMI for zero-interest loan', () => {
  const result = calculateEmi({
    principal: 12000,
    annualInterestRate: 0,
    tenureMonths: 12,
  });

  assert.equal(result.monthlyEmi, 1000);
  assert.equal(result.totalInterest, 0);
  assert.equal(result.totalPayment, 12000);
});

test('should generate a correct amortization schedule', () => {
  const result = generateAmortizationSchedule({
    principal: 100000,
    annualInterestRate: 12,
    tenureMonths: 12,
  });

  assert.equal(result.schedule.length, 12);
  assert.equal(result.schedule[0].interestPaid, 1000);
  assert.equal(result.schedule[0].principalPaid, 7884.88);
  assert.equal(result.schedule[1].interestPaid, 921.15);

  assert.equal(result.schedule[11].remainingBalance, 0);
  assert.equal(result.totalPrincipalPaid, 100000);
});