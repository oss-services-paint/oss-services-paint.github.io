// Rupees, grouped the Indian way: 1,10,000.
export const num = n => n.toLocaleString('en-IN', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = ([lo, hi]) => (hi === undefined || hi === null ? `From ₹${num(lo)}` : hi === lo ? `₹${num(lo)}` : `₹${num(lo)} to ₹${num(hi)}`);
