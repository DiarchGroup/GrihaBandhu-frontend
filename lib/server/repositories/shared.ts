export function formatInrShort(amount: number) {
  if (amount >= 10000000) return `₹${trimDecimal(amount / 10000000)} Cr`;
  if (amount >= 100000) return `₹${trimDecimal(amount / 100000)}L`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function trimDecimal(value: number) {
  return Number.isInteger(value) ? value.toString() : value.toFixed(1);
}

export function nowIso() {
  return new Date().toISOString();
}
