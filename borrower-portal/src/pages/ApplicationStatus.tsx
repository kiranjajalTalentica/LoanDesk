
import { useEffect, useState } from 'react';

interface ApplicationStatusProps {
  role: 'OPS' | 'CREDIT';
  applicationId: string | null;
}

interface LoanApplication {
  loanApplicationId: string;
  loanAmount: number;
  tenure: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  annualInterestRate: number;
  borrower: {
    name: string;
  };
}

function ApplicationStatus({
  role,
  applicationId,
}: ApplicationStatusProps) {
  const [application, setApplication] =
    useState<LoanApplication | null>(null);

  const [error, setError] = useState('');
  const [approving, setApproving] = useState(false);
  const [approvalError, setApprovalError] = useState('');

  useEffect(() => {
    if (!applicationId) return;

    let cancelled = false;

    async function fetchApplication() {
      try {
        const response = await fetch(
          `http://localhost:3000/loan/${applicationId}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
            },
          },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || 'Failed to fetch application',
          );
        }

        if (!cancelled) {
          setApplication(data);
          setError('');
        }
      } catch (error) {
        if (!cancelled) {
          setError(
            error instanceof Error
              ? error.message
              : 'Something went wrong',
          );
        }
      }
    }

    fetchApplication();

    return () => {
      cancelled = true;
    };
  }, [applicationId]);

  async function handleApprove() {
    if (!applicationId || approving) return;

    setApproving(true);
    setApprovalError('');

    try {
      const response = await fetch(
        `http://localhost:3000/loan/${applicationId}/approve`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Failed to approve loan',
        );
      }

      setApplication((current) =>
        current
          ? { ...current, status: 'APPROVED' }
          : current,
      );
    } catch (error) {
      setApprovalError(
        error instanceof Error
          ? error.message
          : 'Something went wrong',
      );
    } finally {
      setApproving(false);
    }
  }

  if (!applicationId) {
    return <p>No loan application created yet.</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  if (!application || application.loanApplicationId !== applicationId) {
    return <p>Loading application details...</p>;
  }

  return (
    <div className="container">
      <h1>Application Status</h1>

      <p>
        Application ID:{' '}
        <strong>{application.loanApplicationId}</strong>
      </p>

      <p>Borrower Name: {application.borrower.name}</p>

      <p>
        Loan Amount: ₹
        {Number(application.loanAmount).toLocaleString('en-IN')}
      </p>

      <p>Tenure: {application.tenure} months</p>

      <p>
        Annual Interest Rate: {application.annualInterestRate}%
      </p>

      <div className="emi-preview">
        <h3>Current Status</h3>
        <h2>{application.status}</h2>
      </div>

      {role === 'CREDIT' && application.status === 'PENDING' && (
        <div>
          <button onClick={handleApprove} disabled={approving}>
            {approving ? 'Approving...' : 'Approve Loan'}
          </button>

          {approvalError && <p>{approvalError}</p>}
        </div>
      )}
    </div>
  );
}

export default ApplicationStatus;
