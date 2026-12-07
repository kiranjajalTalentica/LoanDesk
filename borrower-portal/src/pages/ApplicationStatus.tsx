import { mockApplication } from '../data/mockApplicationStatus';

function ApplicationStatus() {
  const application = mockApplication;

  return (
    <div className="container">
      <h1>Application Status</h1>

      <p>
        Application ID: <strong>{application.applicationId}</strong>
      </p>

      <p>
        Borrower Name: {application.borrowerName}
      </p>

      <p>
        Loan Amount: ₹
        {application.loanAmount.toLocaleString('en-IN')}
      </p>

      <p>
        Tenure: {application.tenure} months
      </p>

      <p>
        Monthly EMI: ₹
        {application.monthlyEmi.toLocaleString('en-IN')}
      </p>

      <div className="emi-preview">
        <h3>Current Status</h3>
        <h2>{application.status}</h2>
      </div>
    </div>
  );
}

export default ApplicationStatus;