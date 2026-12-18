import { describe, expect, it } from "vitest";
import { checkStock, getProduct, listLowStock, salesSummary, searchProducts } from "./inventory";

// Helpers: stop the test with a clear message if a call did not succeed / did not fail.
function okData<T>(result: { ok: true; data: T } | { ok: false; error: string }): T {
  if (!result.ok) throw new Error(`Expected success but got error: ${result.error}`);
  return result.data;
}
function errorText(result: { ok: boolean; error?: string }): string {
  if (result.ok) throw new Error("Expected an error but the call succeeded");
  return result.error ?? "";
}

describe("searchProducts", () => {
  it("finds products by name, ignoring upper and lower case", () => {
    const data = okData(searchProducts("RICE"));
    expect(data.count).toBe(1);
    expect(data.products[0].sku).toBe("P-001");
  });

  it("finds products by category", () => {
    const data = okData(searchProducts("beverages"));
    expect(data.products.map((p) => p.sku).sort()).toEqual(["P-004", "P-012"]);
  });

  it("returns a helpful error when nothing matches", () => {
    expect(errorText(searchProducts("laptop"))).toContain('No products match "laptop"');
  });

  it("rejects empty search text", () => {
    expect(errorText(searchProducts("   "))).toContain("must not be empty");
  });
});

describe("getProduct", () => {
  it("returns all details for a known SKU, ignoring case", () => {
    const product = okData(getProduct("p-002"));
    expect(product.name).toBe("Cooking Oil 5L");
    expect(product.price).toBe(3900);
  });

  it("returns an error for an unknown SKU", () => {
    expect(errorText(getProduct("XYZ"))).toContain('No product with SKU "XYZ"');
  });
});

describe("checkStock", () => {
  it("reports an in-stock product as available", () => {
    const data = okData(checkStock("P-001"));
    expect(data.stock).toBe(40);
    expect(data.available).toBe(true);
  });

  it("reports an out-of-stock product and how many units are missing", () => {
        const data = okData(checkStock("P-007", 5)) as { available: boolean; enough?: boolean; shortBy?: number };
    expect(data.available).toBe(false);
    expect(data.enough).toBe(false);
    expect(data.shortBy).toBe(5);
  });

  it("says enough when the requested quantity equals the stock", () => {
        const data = okData(checkStock("P-004", 8)) as { enough?: boolean; shortBy?: number };
    expect(data.enough).toBe(true);
    expect(data.shortBy).toBe(0);
  });

  it("rejects a quantity that is not a positive whole number", () => {
    expect(errorText(checkStock("P-001", 2.5))).toContain("whole number");
    expect(errorText(checkStock("P-001", 0))).toContain("whole number");
    expect(errorText(checkStock("P-001", -3))).toContain("whole number");
  });

  it("returns an error for an unknown SKU", () => {
    expect(errorText(checkStock("NOPE", 1))).toContain("No product with SKU");
  });
});

describe("listLowStock", () => {
  it("lists products at or below their own reorder level, lowest stock first", () => {
    const data = okData(listLowStock());
    expect(data.count).toBe(4);
    expect(data.products.map((p) => p.sku)).toEqual(["P-007", "P-010", "P-004", "P-002"]);
    expect(data.products[0].status).toBe("out_of_stock");
    expect(data.products[1].status).toBe("low_stock");
  });

  it("uses one threshold for every product when given", () => {
    const data = okData(listLowStock(0));
    expect(data.products.map((p) => p.sku)).toEqual(["P-007"]);
  });

  it("rejects a negative or fractional threshold", () => {
    expect(errorText(listLowStock(-1))).toContain("Threshold");
    expect(errorText(listLowStock(1.5))).toContain("Threshold");
  });
});

describe("salesSummary", () => {
  it("summarizes a date range (expected numbers worked out from the sample data)", () => {
    const data = okData(salesSummary("2026-12-01", "2026-12-07"));
    expect(data.salesCount).toBe(9);
    expect(data.totalUnits).toBe(113);
    expect(data.totalRevenuePKR).toBe(57740);
    expect(data.topProductsByRevenue.map((p) => p.sku)).toEqual(["P-002", "P-004", "P-001"]);
  });

  it("covers all sales when no dates are given", () => {
    const data = okData(salesSummary());
    expect(data.salesCount).toBe(18);
    expect(data.totalUnits).toBe(238);
    expect(data.totalRevenuePKR).toBe(126680);
    expect(data.inventory).toEqual({ totalProducts: 12, outOfStock: 1, lowStock: 3, stockValuePKR: 301920 });
  });

  it("handles a range with only a start date", () => {
    const data = okData(salesSummary("2026-12-10"));
    expect(data.salesCount).toBe(7);
    expect(data.totalRevenuePKR).toBe(51600);
  });

  it("rejects a start date after the end date", () => {
    expect(errorText(salesSummary("2026-12-10", "2026-12-01"))).toContain("must not be after");
  });

  it("rejects a badly formatted date", () => {
    expect(errorText(salesSummary("10-12-2026"))).toContain("YYYY-MM-DD");
  });

  it("returns an error when there are no sales in the range", () => {
    expect(errorText(salesSummary("2027-01-01", "2027-01-31"))).toContain("No sales found");
  });
});