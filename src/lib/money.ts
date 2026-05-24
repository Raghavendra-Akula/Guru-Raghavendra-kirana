export function formatINR(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(paise / 100);
}

export function paiseToRupees(paise: number) {
  return Math.round(paise) / 100;
}

export function rupeesToPaise(rupees: number) {
  return Math.round(rupees * 100);
}
