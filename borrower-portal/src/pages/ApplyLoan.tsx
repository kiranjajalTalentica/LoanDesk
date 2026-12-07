
import { useState } from 'react';
import { calculateEmi } from '../../../src/loan-calc/emi';
import LoanForm from '../components/LoanForm';
import EmiPreview from '../components/EmiPreview';
import '../App.css';

function ApplyLoan() {
  const [amount, setAmount] = useState(500000);
  const [tenure, setTenure] = useState(36);
  const [pan, setPan] = useState('');
  const [mobile, setMobile] = useState('');

  const emiResult = calculateEmi({
    principal: amount,
    annualInterestRate: 10.5,
    tenureMonths: tenure,
  });

  function validateForm() {
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
    const mobileRegex = /^[6-9]\d{9}$/;

    if (!panRegex.test(pan)) {
      alert('Please enter a valid PAN number.');
      return false;
    }

    if (!mobileRegex.test(mobile)) {
      alert('Please enter a valid mobile number.');
      return false;
    }

    if (amount <= 0 || tenure <= 0) {
      alert('Please enter a valid loan amount and tenure.');
      return false;
    }

    return true;
  }

  function handleSubmit() {
    if (validateForm()) {
      alert('Application submitted successfully!');
    }
  }

  return (
    <div className="container">
      <h1>Loan Application</h1>
      <p>Enter your details to apply for a personal loan.</p>

      <LoanForm
        amount={amount}
        tenure={tenure}
        pan={pan}
        mobile={mobile}
        onAmountChange={setAmount}
        onTenureChange={setTenure}
        onPanChange={setPan}
        onMobileChange={setMobile}
        onSubmit={handleSubmit}
      />

      <EmiPreview
        monthlyEmi={emiResult.monthlyEmi}
        totalInterest={emiResult.totalInterest}
        totalPayment={emiResult.totalPayment}
      />
    </div>
  );
}

export default ApplyLoan;
