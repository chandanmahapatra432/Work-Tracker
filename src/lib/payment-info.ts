// Bank and UPI details come from environment variables, not from the code:
// this repo is public, so account numbers must never be committed.
// Set BANK_NAME, BANK_ACCOUNT_NUMBER, BANK_IFSC and UPI_ID in .env.local and in Vercel.
export type PaymentInfo = {
  bankName: string | null;
  accountNumber: string | null;
  ifsc: string | null;
  upiId: string | null;
};

export function getPaymentInfo(): PaymentInfo | null {
  const read = (key: string) => process.env[key]?.trim() || null;
  const info = {
    bankName: read("BANK_NAME"),
    accountNumber: read("BANK_ACCOUNT_NUMBER"),
    ifsc: read("BANK_IFSC"),
    upiId: read("UPI_ID"),
  };
  return Object.values(info).some(Boolean) ? info : null;
}

/** A UPI deep link; scanning it opens any UPI app with the payee filled in. */
export function upiPaymentLink(upiId: string, payeeName: string, note: string): string {
  const params = new URLSearchParams({ pa: upiId, pn: payeeName, cu: "INR", tn: note });
  return `upi://pay?${params.toString()}`;
}
