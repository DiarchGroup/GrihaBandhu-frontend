// Convert numbers to Title Case words in the Indian numbering system:
// 100 -> "One Hundred", 1000 -> "One Thousand", 100000 -> "One Lakh", 10000000 -> "One Crore"

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];

const TENS = [
  "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
];

function convertBelowThousand(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n];
  if (n < 100) {
    const ten = Math.floor(n / 10);
    const rem = n % 10;
    return TENS[ten] + (rem > 0 ? " " + ONES[rem] : "");
  }
  const hundred = Math.floor(n / 100);
  const rem = n % 100;
  return ONES[hundred] + " Hundred" + (rem > 0 ? " " + convertBelowThousand(rem) : "");
}

export function inrInWords(amount: number | null | undefined): string | null {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return null;

  let n = Math.floor(Math.abs(amount));
  if (n === 0) return "Zero";

  const parts: string[] = [];

  const crore = Math.floor(n / 10_000_000);
  n %= 10_000_000;

  const lakh = Math.floor(n / 100_000);
  n %= 100_000;

  const thousand = Math.floor(n / 1_000);
  n %= 1_000;

  const remainder = n;

  if (crore > 0) parts.push(convertBelowThousand(crore) + " Crore");
  if (lakh > 0) parts.push(convertBelowThousand(lakh) + " Lakh");
  if (thousand > 0) parts.push(convertBelowThousand(thousand) + " Thousand");
  if (remainder > 0) parts.push(convertBelowThousand(remainder));

  const result = parts.join(" ");
  return amount < 0 ? `Minus ${result}` : result;
}
