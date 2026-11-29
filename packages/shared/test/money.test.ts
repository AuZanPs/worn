import { describe, expect, it } from "vitest";
import { formatMoney, parseAmount } from "../src/money";
import { shouldAccept } from "../src/merge";

describe("money", () => {
  it("parses typed prices", () => {
    expect(parseAmount("1,299.50", "USD")).toBe(129950);
    expect(parseAmount("$80", "USD")).toBe(8000);
    expect(parseAmount("12,5", "EUR")).toBe(1250);
    expect(parseAmount("Rp 450.000", "IDR")).toBe(450000);
    expect(parseAmount("", "USD")).toBeNull();
  });

  it("formats minor units", () => {
    expect(formatMoney(129950, "USD")).toBe("$1,299.50");
    expect(formatMoney(129950, "USD", "en-US", true)).toBe("$1,300");
    expect(formatMoney(450000, "IDR")).toContain("450,000");
  });
});

describe("shouldAccept", () => {
  it("is last write wins with sticky deletes", () => {
    expect(shouldAccept(undefined, { updatedAt: 1, deletedAt: null })).toBe(true);
    expect(shouldAccept({ updatedAt: 5, deletedAt: null }, { updatedAt: 4, deletedAt: null })).toBe(false);
    expect(shouldAccept({ updatedAt: 5, deletedAt: null }, { updatedAt: 5, deletedAt: null })).toBe(true);
    expect(shouldAccept({ updatedAt: 5, deletedAt: 5 }, { updatedAt: 9, deletedAt: null })).toBe(false);
  });
});
