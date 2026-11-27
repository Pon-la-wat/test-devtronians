import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../src/App";

afterEach(cleanup);

function setup() {
  render(<App path="/office-qa-discount" />);
  const user = userEvent.setup();
  const price = screen.getByRole("textbox", { name: "ราคา (บาท)" });
  const percent = screen.getByRole("textbox", { name: "ส่วนลด (%)" });
  async function calc(p: string, d: string) {
    await user.clear(price);
    await user.clear(percent);
    if (p) await user.type(price, p);
    if (d) await user.type(percent, d);
    await user.click(screen.getByRole("button", { name: "คำนวณ" }));
  }
  return { user, price, percent, calc };
}

function shown() {
  return {
    discount: screen.queryByTestId("discount")?.textContent ?? null,
    net: screen.queryByTestId("net")?.textContent ?? null,
  };
}

describe("office QA discount", () => {
  it("[EX-1] 1250 with 20% shows discount 250.00 บาท and net 1,000.00 บาท", async () => {
    const { calc } = setup();
    await calc("1250", "20");
    expect(shown()).toEqual({
      discount: "250.00 บาท",
      net: "1,000.00 บาท",
    });
  });

  it("[EX-1] pressing Enter calculates too", async () => {
    const { user, price, percent } = setup();
    await user.type(price, "1250");
    await user.type(percent, "20{Enter}");
    expect(shown().net).toBe("1,000.00 บาท");
  });

  it("[EX-2] 0.01 with 50% rounds the 0.005 discount half up to 0.01, net 0.00", async () => {
    const { calc } = setup();
    await calc("0.01", "50");
    expect(shown()).toEqual({ discount: "0.01 บาท", net: "0.00 บาท" });
  });

  it("[EX-2] float-prone values stay exact and discount plus net equals the price", async () => {
    const { calc } = setup();
    await calc("1.15", "10"); // 0.115 -> 0.12 ; net 1.03
    expect(shown()).toEqual({ discount: "0.12 บาท", net: "1.03 บาท" });
    await calc("0.07", "50"); // 0.035 -> 0.04 ; net 0.03
    expect(shown()).toEqual({ discount: "0.04 บาท", net: "0.03 บาท" });
  });

  it("[EX-3] price 0 with 100% gives 0.00 and 0.00", async () => {
    const { calc } = setup();
    await calc("0", "100");
    expect(shown()).toEqual({ discount: "0.00 บาท", net: "0.00 บาท" });
  });

  it("[EX-3] the maximum price with 0% keeps the full price", async () => {
    const { calc } = setup();
    await calc("999999999.99", "0");
    expect(shown()).toEqual({
      discount: "0.00 บาท",
      net: "999,999,999.99 บาท",
    });
  });

  it("[EX-3] 500 with 100% gives discount 500.00 and net 0.00", async () => {
    const { calc } = setup();
    await calc("500", "100");
    expect(shown()).toEqual({ discount: "500.00 บาท", net: "0.00 บาท" });
  });

  it("[EX-4] after a result, discount 101 shows a Thai error and clears the result", async () => {
    const { calc } = setup();
    await calc("1250", "20");
    await calc("1250", "101");
    expect(await screen.findByText("ส่วนลดต้องไม่เกิน 100")).toBeTruthy();
    expect(shown()).toEqual({ discount: null, net: null });
    expect(
      screen.getByRole("textbox", { name: "ส่วนลด (%)" }).getAttribute("aria-invalid"),
    ).toBe("true");
  });

  it("[EX-4] after a result, price -5 shows a Thai error and clears the result", async () => {
    const { calc } = setup();
    await calc("1250", "20");
    await calc("-5", "20");
    expect(await screen.findByText("ราคาต้องไม่ติดลบ")).toBeTruthy();
    expect(shown()).toEqual({ discount: null, net: null });
  });

  it("[EX-4] empty fields and non-numbers are reported per field and clear the result", async () => {
    const { calc } = setup();
    await calc("1250", "20");
    await calc("", "");
    expect(await screen.findByText("กรุณากรอกราคา")).toBeTruthy();
    expect(screen.getByText("กรุณากรอกส่วนลด")).toBeTruthy();
    expect(shown()).toEqual({ discount: null, net: null });
    await calc("abc", "1e2");
    expect(screen.getByText("ราคาต้องเป็นตัวเลขเท่านั้น")).toBeTruthy();
    expect(screen.getByText("ส่วนลดต้องเป็นตัวเลขเท่านั้น")).toBeTruthy();
    expect(shown()).toEqual({ discount: null, net: null });
  });

  it("[EX-5] price 10.123 reports more than 2 decimals and shows no result", async () => {
    const { calc } = setup();
    await calc("10.123", "10");
    expect(
      await screen.findByText("ราคาต้องมีทศนิยมไม่เกิน 2 ตำแหน่ง"),
    ).toBeTruthy();
    expect(shown()).toEqual({ discount: null, net: null });
  });

  it("[EX-5] discount 5.555 reports more than 2 decimals and shows no result", async () => {
    const { calc } = setup();
    await calc("100", "5.555");
    expect(
      await screen.findByText("ส่วนลดต้องมีทศนิยมไม่เกิน 2 ตำแหน่ง"),
    ).toBeTruthy();
    expect(shown()).toEqual({ discount: null, net: null });
  });

  it("[EX-5] price 1000000000 is over the limit and shows no result", async () => {
    const { calc } = setup();
    await calc("1000000000", "10");
    expect(
      await screen.findByText("ราคาต้องไม่เกิน 999,999,999.99 บาท"),
    ).toBeTruthy();
    expect(shown()).toEqual({ discount: null, net: null });
  });

  it("[EX-6] the clear button empties inputs, result and errors", async () => {
    const { user, price, percent, calc } = setup();
    await calc("1250", "20");
    expect(shown().net).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "ล้างค่า" }));
    expect((price as HTMLInputElement).value).toBe("");
    expect((percent as HTMLInputElement).value).toBe("");
    expect(shown()).toEqual({ discount: null, net: null });

    await calc("-1", "200");
    expect(await screen.findByText("ราคาต้องไม่ติดลบ")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "ล้างค่า" }));
    expect(screen.queryAllByRole("alert")).toHaveLength(0);
    expect((price as HTMLInputElement).value).toBe("");
  });

  it("[EX-8] the old home page is unchanged and the new page needs no sign-in", () => {
    render(<App path="/" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Devtronians" }),
    ).toBeTruthy();
  });
});
