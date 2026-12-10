
interface LoanFormProps {
  name: string;
  amount: number;
  tenure: number;
  pan: string;
  mobile: string;
  isSubmitting: boolean;
  onNameChange: (value: string) => void;
  onAmountChange: (value: number) => void;
  onTenureChange: (value: number) => void;
  onPanChange: (value: string) => void;
  onMobileChange: (value: string) => void;
  onSubmit: () => void;
}

function LoanForm({
  name,
  amount,
  tenure,
  pan,
  mobile,
  isSubmitting,
  onNameChange,
  onAmountChange,
  onTenureChange,
  onPanChange,
  onMobileChange,
  onSubmit,
}: LoanFormProps) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
        <div className="form-group">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          type="string"
          value={name}
          onChange={(event) =>
            onNameChange(event.target.value)
          }
        />
      </div>
      <div className="form-group">
        <label htmlFor="amount">Loan Amount (₹)</label>
        <input
          id="amount"
          type="number"
          value={amount}
          onChange={(event) =>
            onAmountChange(Number(event.target.value))
          }
        />
      </div>

      <div className="form-group">
        <label htmlFor="tenure">Loan Tenure (months)</label>
        <input
          id="tenure"
          type="number"
          value={tenure}
          onChange={(event) =>
            onTenureChange(Number(event.target.value))
          }
        />
      </div>

      <div className="form-group">
        <label htmlFor="pan">PAN Number</label>
        <input
          id="pan"
          type="text"
          placeholder="ABCDE1234F"
          value={pan}
          maxLength={10}
          onChange={(event) =>
            onPanChange(event.target.value.toUpperCase())
          }
        />
      </div>

      <div className="form-group">
        <label htmlFor="mobile">Mobile Number</label>
        <input
          id="mobile"
          type="tel"
          placeholder="10-digit mobile number"
          value={mobile}
          maxLength={10}
          onChange={(event) =>
            onMobileChange(event.target.value.replace(/\D/g, ''))
          }
        />
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting...' : 'Submit Application'}
      </button>
    </form>
  );
}

export default LoanForm;
