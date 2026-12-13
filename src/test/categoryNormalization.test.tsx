import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { normalizeCategory } from "@/lib/category";
import { transactionCreateSchema, recurringCreateSchema } from "@/lib/validations";
import { filterLedger, LedgerRow } from "@/lib/ledger";

vi.mock("@/hooks/useCustomCategories", () => ({
  useCustomCategories: () => ({
    data: [{ id: "1", user_id: "u1", name: "Food", emoji: null, display_order: 0, created_at: "" }],
  }),
  formatCategoryLabel: (c: { name: string; emoji?: string | null }) => normalizeCategory(c.name),
}));

vi.mock("@/hooks/useTransactions", () => ({
  useTransactions: () => ({
    data: [
      { id: "t1", category: "food" },
      { id: "t2", category: "Food" },
      { id: "t3", category: "FOOD" },
      { id: "t4", category: "snacks" },
      { id: "t5", category: "Snacks" },
    ],
  }),
}));

import CategoryPicker from "@/components/CategoryPicker";

const VALID_UUID = "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d";

describe("Category normalization (always ALL CAPS, case-insensitive)", () => {
  afterEach(() => cleanup());

  it("normalizes mixed-case categories to trimmed uppercase", () => {
    expect(normalizeCategory("food")).toBe("FOOD");
    expect(normalizeCategory(" Food ")).toBe("FOOD");
    expect(normalizeCategory("FOOD")).toBe("FOOD");
    expect(normalizeCategory("Home Rent")).toBe("HOME RENT");
  });

  it("transforms transaction and recurring categories to ALL CAPS on schema parse", () => {
    const tx = transactionCreateSchema.parse({
      wallet_id: VALID_UUID,
      type: "expense",
      amount: 120,
      category: "  food ",
      date: "2026-12-14",
    });
    expect(tx.category).toBe("FOOD");

    const rec = recurringCreateSchema.parse({
      wallet_id: VALID_UUID,
      type: "income",
      amount: 50000,
      category: "Salary",
      day_of_month: 1,
    });
    expect(rec.category).toBe("SALARY");
  });

  it("matches ledger rows case-insensitively by category", () => {
    const rows: LedgerRow[] = [
      { id: "1", date: "2026-12-01", type: "expense", amount: 50, category: "food", wallet_id: "w1" },
      { id: "2", date: "2026-12-02", type: "expense", amount: 60, category: "Food", wallet_id: "w1" },
      { id: "3", date: "2026-12-03", type: "expense", amount: 70, category: "FOOD", wallet_id: "w1" },
      { id: "4", date: "2026-12-04", type: "expense", amount: 80, category: "TRANSPORT", wallet_id: "w1" },
    ];
    expect(filterLedger(rows, { category: "FOOD" }).map((r) => r.id)).toEqual(["1", "2", "3"]);
  });

  it("converts typed input in CategoryPicker to uppercase and deduplicates past categories", () => {
    const onChange = vi.fn();
    render(<CategoryPicker value="" onChange={onChange} />);

    const input = screen.getByPlaceholderText(/type or select a category/i);
    fireEvent.focus(input);

    // "food", "Food", "FOOD" all collapse to a single "FOOD", and "snacks"/"Snacks" collapse to one "SNACKS"
    expect(screen.getAllByRole("button", { name: /^FOOD$/i })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /^SNACKS$/i })).toHaveLength(1);

    fireEvent.change(input, { target: { value: "coffee" } });
    expect(onChange).toHaveBeenCalledWith("COFFEE");
  });
});

