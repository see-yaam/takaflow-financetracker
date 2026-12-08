/** Mobile-financial-service wallets that charge a cash-out fee. */
const MFS_NAME = /(bkash|বিকাশ|nagad|নগদ|rocket|রকেট)/i;

export function isMfsWallet(name: string | null | undefined): boolean {
  return !!name && MFS_NAME.test(name);
}

/** Common BD cash-out rates (percent). */
export const CASH_OUT_RATES = [1.49, 1.85] as const;

/** Fee for cashing out `amount` at `ratePct` percent, rounded to paisa. */
export function computeCashOutFee(amount: number, ratePct: number): number {
  if (!Number.isFinite(amount) || !Number.isFinite(ratePct) || amount <= 0 || ratePct <= 0) return 0;
  return Math.round(amount * ratePct) / 100;
}
