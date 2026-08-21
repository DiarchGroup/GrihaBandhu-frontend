// Indian numbering in words, for a figure that's hard to read at a glance:
// ₹1,00,00,000 is "1 crore" but the digit groups don't say so.
//
// Rounded to two decimals and trimmed, so 1.50 reads "1.5 crore" and 1.00
// reads "1 crore" rather than carrying a dead ".00".

const CRORE = 10_000_000;
const LAKH = 100_000;
const THOUSAND = 1_000;

function trim(n: number): string {
  return String(Number(n.toFixed(2)));
}

export function inrInWords(amount: number | null | undefined): string | null {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return null;
  const n = Math.abs(amount);
  if (n === 0) return "Zero";

  const sign = amount < 0 ? "-" : "";
  if (n >= CRORE) return `${sign}${trim(n / CRORE)} crore`;
  if (n >= LAKH) return `${sign}${trim(n / LAKH)} lakh`;
  if (n >= THOUSAND) return `${sign}${trim(n / THOUSAND)} thousand`;
  // Under a thousand the figure is already legible on its own.
  return `${sign}${trim(n)} rupees`;
}
