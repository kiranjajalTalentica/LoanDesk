
import { useState } from 'react';
import { calculateEmi } from '../../../src/loan-calc/emi';
import LoanForm from '../components/LoanForm';
import EmiPreview from '../components/EmiPreview';
import '../App.css';

interface ApplyLoanProps {
  onApplicationCreated: (applicationId: string) => void;
}

function ApplyLoan({ onApplicationCreated }: ApplyLoanProps) {
  const [amount, setAmount] = useState(500000);
  const [tenure, setTenure] = useState(36);
  const [pan, setPan] = useState('');
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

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

  async function handleSubmit() {
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSubmitError('');
    setSuccessMessage('');

    try {
        const borrowerResponse = await fetch(
        'http://localhost:3000/borrowers',
        {
            method: 'POST',
            headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
            },
            body: JSON.stringify({ name, pan, mobile }),
        },
        );

        const borrower = await borrowerResponse.json();

        if (!borrowerResponse.ok) {
            throw new Error(borrower.message || 'Failed to create borrower');
        }

        console.log('calling loan application api')

        const loanResponse = await fetch('http://localhost:3000/loan', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
          },
          body: JSON.stringify({
            borrowerId: borrower.id,
            loanAmount: amount,
            tenure,
          }),
        });

        const loanApplication = await loanResponse.json();

        if (!loanResponse.ok) {
          throw new Error(
            loanApplication.message || 'Failed to create loan application',
          );
        }

        onApplicationCreated(loanApplication.loanApplicationId);

        setSuccessMessage(
          `Loan application created successfully! Application ID: ${loanApplication.loanApplicationId}`,
        );
    } catch (error) {
        setSubmitError(
        error instanceof Error ? error.message : 'Something went wrong',
        );
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <div className="container">
      <h1>Loan Application</h1>
      <p>Enter your details to apply for a personal loan.</p>

      <LoanForm
        name={name}
        amount={amount}
        tenure={tenure}
        pan={pan}
        mobile={mobile}
        isSubmitting={isSubmitting}
        onNameChange={setName}
        onAmountChange={setAmount}
        onTenureChange={setTenure}
        onPanChange={setPan}
        onMobileChange={setMobile}
        onSubmit={handleSubmit}
      />

      {isSubmitting && <p>Submitting your application...</p>}

      {submitError && (
        <p className="error-message">{submitError}</p>
      )}

      {successMessage && (
        <p className="success-message">{successMessage}</p>
      )}

      <EmiPreview
        monthlyEmi={emiResult.monthlyEmi}
        totalInterest={emiResult.totalInterest}
        totalPayment={emiResult.totalPayment}
      />
    </div>
  );
}

export default ApplyLoan;
