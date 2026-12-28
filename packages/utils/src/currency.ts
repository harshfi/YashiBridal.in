const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/**
 * Formats integer paise into Indian Rupee display (e.g. 149900 -> "₹1,499").
 */
export function formatINR(paise: number): string {
  const rupees = paise / 100;
  if (Number.isInteger(rupees)) {
    return inrWholeFormatter.format(rupees);
  }
  return inrFormatter.format(rupees);
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
