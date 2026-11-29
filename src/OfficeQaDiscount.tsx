import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { calculate, parsePercent, parsePrice } from "./discount";

export const OFFICE_QA_DISCOUNT_PATH = "/office-qa-discount";

interface Result {
  discount: string;
  net: string;
}

/** Discount calculator for QA Office: runs entirely in the browser. */
export function OfficeQaDiscount() {
  const [price, setPrice] = useState("");
  const [percent, setPercent] = useState("");
  const [priceError, setPriceError] = useState("");
  const [percentError, setPercentError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const percentRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const previousTitle = document.title;
    const previousLang = document.documentElement.lang;
    document.title = "คำนวณส่วนลด | QA Office";
    document.documentElement.lang = "th";
    return () => {
      document.title = previousTitle;
      document.documentElement.lang = previousLang;
    };
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    const p = parsePrice(price);
    const d = parsePercent(percent);
    setPriceError(p.ok ? "" : p.message);
    setPercentError(d.ok ? "" : d.message);
    setResult(p.ok && d.ok ? calculate(p.units, d.units) : null);
    if (!p.ok) priceRef.current?.focus();
    else if (!d.ok) percentRef.current?.focus();
  }

  function clear() {
    setPrice("");
    setPercent("");
    setPriceError("");
    setPercentError("");
    setResult(null);
  }

  return (
    <main className="calc">
      <h1>คำนวณส่วนลดและราคาสุทธิ</h1>
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="price">ราคา (บาท)</label>
          <input
            id="price"
            ref={priceRef}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            aria-invalid={priceError !== ""}
            aria-describedby={priceError ? "price-error" : undefined}
          />
          {priceError && (
            <p id="price-error" className="error" role="alert">
              {priceError}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="percent">ส่วนลด (%)</label>
          <input
            id="percent"
            ref={percentRef}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            aria-invalid={percentError !== ""}
            aria-describedby={percentError ? "percent-error" : undefined}
          />
          {percentError && (
            <p id="percent-error" className="error" role="alert">
              {percentError}
            </p>
          )}
        </div>
        <div className="actions">
          <button type="submit">คำนวณ</button>
          <button type="button" onClick={clear}>
            ล้างค่า
          </button>
        </div>
      </form>
      <section aria-label="ผลการคำนวณ" aria-live="polite">
        {result && (
          <dl className="result">
            <dt>ยอดส่วนลด</dt>
            <dd data-testid="discount">{result.discount}</dd>
            <dt>ราคาสุทธิ</dt>
            <dd data-testid="net">{result.net}</dd>
          </dl>
        )}
      </section>
    </main>
  );
}
