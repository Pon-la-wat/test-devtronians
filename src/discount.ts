/** Discount maths in whole integers (satang / hundredths of a percent): no float drift. */

export type FieldResult =
  | { ok: true; units: bigint }
  | { ok: false; message: string };

const MAX_PRICE_SATANG = 99_999_999_999n; // 999,999,999.99 baht
const MAX_PERCENT_HUNDREDTHS = 10_000n; // 100.00 %

export function parseDecimal(
  raw: string,
  label: string,
  max: bigint,
  maxText: string,
): FieldResult {
  const text = raw.trim();
  if (text === "") return { ok: false, message: `กรุณากรอก${label}` };
  const match = /^(-?)(\d+\.?\d*|\.\d+)$/.exec(text);
  if (!match) {
    return {
      ok: false,
      message: `${label}ต้องเป็นตัวเลขเท่านั้น (ไม่ต้องใส่จุลภาค)`,
    };
  }
  const negative = match[1] === "-";
  const [whole = "", fraction = ""] = (match[2] ?? "").split(".");
  const hasValue = /[1-9]/.test(whole + fraction);
  if (negative && hasValue) {
    return { ok: false, message: `${label}ต้องไม่ติดลบ` };
  }
  if (fraction.length > 2) {
    return {
      ok: false,
      message: `${label}ต้องมีทศนิยมไม่เกิน 2 ตำแหน่ง`,
    };
  }
  const units = BigInt((whole || "0") + fraction.padEnd(2, "0"));
  if (units > max) {
    return { ok: false, message: `${label}ต้องไม่เกิน ${maxText}` };
  }
  return { ok: true, units };
}

export function parsePrice(raw: string): FieldResult {
  return parseDecimal(raw, "ราคา", MAX_PRICE_SATANG, "999,999,999.99 บาท");
}

export function parsePercent(raw: string): FieldResult {
  return parseDecimal(raw, "ส่วนลด", MAX_PERCENT_HUNDREDTHS, "100");
}

export function formatBaht(satang: bigint): string {
  const whole = (satang / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const fraction = (satang % 100n).toString().padStart(2, "0");
  return `${whole}.${fraction} บาท`;
}

export function calculate(priceSatang: bigint, percentHundredths: bigint) {
  const denominator = 10_000n;
  // round half up: floor((2n + d) / 2d)
  const discount =
    (2n * priceSatang * percentHundredths + denominator) / (2n * denominator);
  return {
    discount: formatBaht(discount),
    net: formatBaht(priceSatang - discount),
  };
}
