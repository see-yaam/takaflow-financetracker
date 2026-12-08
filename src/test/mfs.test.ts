import { describe, it, expect } from "vitest";
import { computeCashOutFee, isMfsWallet } from "@/lib/mfs";

describe("cash-out fee", () => {
  it("computes 1.85% and 1.49% to the paisa", () => {
    expect(computeCashOutFee(1000, 1.85)).toBe(18.5);
    expect(computeCashOutFee(2500, 1.49)).toBe(37.25);
    expect(computeCashOutFee(0, 1.85)).toBe(0);
    expect(computeCashOutFee(100, -1)).toBe(0);
  });
  it("only applies to bKash/Nagad/Rocket wallets", () => {
    expect(isMfsWallet("bKash Personal")).toBe(true);
    expect(isMfsWallet("নগদ")).toBe(true);
    expect(isMfsWallet("City Bank")).toBe(false);
    expect(isMfsWallet(undefined)).toBe(false);
  });
});
