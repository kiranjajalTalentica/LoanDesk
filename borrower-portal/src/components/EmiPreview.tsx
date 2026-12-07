interface EmiPreviewProps {
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
}

function EmiPreview({
  monthlyEmi,
  totalInterest,
  totalPayment,
}: EmiPreviewProps) {
  return (
    <div className="emi-preview">
      <h3>Estimated Monthly EMI</h3>

      <h2>₹{monthlyEmi.toLocaleString('en-IN')}</h2>

      <p>
        Total Interest: ₹
        {totalInterest.toLocaleString('en-IN')}
      </p>

      <p>
        Total Payment: ₹
        {totalPayment.toLocaleString('en-IN')}
      </p>
    </div>
  );
}

export default EmiPreview;