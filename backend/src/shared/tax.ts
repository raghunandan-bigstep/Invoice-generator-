// Tax helpers — ported verbatim from invoice.html so client and server agree.

export interface GstSplit {
  cgst: number;
  sgst: number;
  igst: number;
  intraState: boolean;
}

// CGST + SGST when seller and place-of-supply share a state, else IGST.
export function splitGst(
  taxableValue: number,
  ratePercent: number,
  sellerStateCode: string,
  posStateCode: string,
): GstSplit {
  const totalTax = taxableValue * (ratePercent / 100);
  if (sellerStateCode && posStateCode && sellerStateCode === posStateCode) {
    return { cgst: totalTax / 2, sgst: totalTax / 2, igst: 0, intraState: true };
  }
  return { cgst: 0, sgst: 0, igst: totalTax, intraState: false };
}

const ONES = [
  'Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine',
  'Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen',
];
const TENS = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];

function twoDigit(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10), o = n % 10;
  return TENS[t] + (o ? ' ' + ONES[o] : '');
}

function threeDigit(n: number): string {
  const h = Math.floor(n / 100), r = n % 100;
  let s = '';
  if (h) s += ONES[h] + ' Hundred';
  if (r) s += (s ? ' ' : '') + twoDigit(r);
  return s;
}

// Indian numbering: crore, lakh, thousand, hundreds-tens-ones.
function intToWords(n: number): string {
  if (n === 0) return 'Zero';
  const c = Math.floor(n / 10000000);
  const l = Math.floor((n % 10000000) / 100000);
  const t = Math.floor((n % 100000) / 1000);
  const r = n % 1000;
  const parts: string[] = [];
  if (c) parts.push(intToWords(c) + ' Crore');
  if (l) parts.push(twoDigit(l) + ' Lakh');
  if (t) parts.push(twoDigit(t) + ' Thousand');
  if (r) parts.push(threeDigit(r));
  return parts.join(' ');
}

export function inrInWords(amount: number): string {
  const safe = Math.max(0, Number(amount) || 0);
  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);
  let out = intToWords(rupees) + ' Rupees';
  if (paise > 0) out += ' and ' + twoDigit(paise) + ' Paise';
  return out + ' Only';
}
