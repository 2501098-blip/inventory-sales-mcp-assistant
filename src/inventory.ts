import { products, sales } from "./data";

// Har function ya {ok: true, data} deta hai ya {ok: false, error}.
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const good = <T>(data: T): Result<T> => ({ ok: true, data });
const bad = (error: string): Result<never> => ({ ok: false, error });

const findBySku = (sku: string) =>
  products.find((p) => p.sku.toLowerCase() === sku.trim().toLowerCase());

export function searchProducts(query: string) {
  const q = query.trim().toLowerCase();
  if (q === "") return bad("Search text must not be empty.");
  const matches = products
    .filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    )
    .map((p) => ({
      sku: p.sku,
      name: p.name,
      category: p.category,
      price: p.price,
      stock: p.stock,
    }));
  if (matches.length === 0) {
    return bad(`No products match "${query}". Try a shorter word or a category name.`);
  }
  return good({ count: matches.length, products: matches });
}

export function getProduct(sku: string) {
  const product = findBySku(sku);
  if (!product) {
    return bad(`No product with SKU "${sku}". Use search_products to find the right SKU.`);
  }
  return good(product);
}

export function checkStock(sku: string, quantity?: number) {
  const product = findBySku(sku);
  if (!product) {
    return bad(`No product with SKU "${sku}". Use search_products to find the right SKU.`);
  }
  if (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 1)) {
    return bad("Quantity must be a whole number of at least 1.");
  }
  const base = {
    sku: product.sku,
    name: product.name,
    stock: product.stock,
    available: product.stock > 0,
  };
  if (quantity === undefined) return good(base);
  return good({
    ...base,
    requested: quantity,
    enough: product.stock >= quantity,
    shortBy: Math.max(0, quantity - product.stock),
  });
}

export function listLowStock(threshold?: number) {
  if (threshold !== undefined && (!Number.isInteger(threshold) || threshold < 0)) {
    return bad("Threshold must be a whole number, 0 or more.");
  }
  const low = products
    .filter((p) => p.stock <= (threshold ?? p.reorderLevel))
    .sort((a, b) => a.stock - b.stock)
    .map((p) => ({
      sku: p.sku,
      name: p.name,
      stock: p.stock,
      reorderLevel: p.reorderLevel,
      status: p.stock === 0 ? "out_of_stock" : "low_stock",
    }));
  return good({ count: low.length, products: low });
}

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

export function salesSummary(from?: string, to?: string) {
  if (from !== undefined && !DATE_FORMAT.test(from)) return bad("Use the format YYYY-MM-DD for from.");
  if (to !== undefined && !DATE_FORMAT.test(to)) return bad("Use the format YYYY-MM-DD for to.");
  if (from && to && from > to) {
    return bad(`"from" (${from}) must not be after "to" (${to}).`);
  }
  const inRange = sales.filter((s) => (!from || s.date >= from) && (!to || s.date <= to));
  if (inRange.length === 0) {
    return bad("No sales found in that date range. Sample data covers 2026-12-01 to 2026-12-16.");
  }

  const bySku = new Map<string, { name: string; units: number; revenue: number }>();
  let totalUnits = 0;
  let totalRevenue = 0;
  for (const sale of inRange) {
    const product = products.find((p) => p.sku === sale.sku);
    if (!product) continue;
    const revenue = product.price * sale.quantity;
    totalUnits += sale.quantity;
    totalRevenue += revenue;
    const row = bySku.get(sale.sku) ?? { name: product.name, units: 0, revenue: 0 };
    row.units += sale.quantity;
    row.revenue += revenue;
    bySku.set(sale.sku, row);
  }

  const topProducts = [...bySku.entries()]
    .map(([sku, row]) => ({ sku, ...row }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 3);

  return good({
    period: { from: from ?? "start", to: to ?? "end" },
    salesCount: inRange.length,
    totalUnits,
    totalRevenuePKR: totalRevenue,
    topProductsByRevenue: topProducts,
    inventory: {
      totalProducts: products.length,
      outOfStock: products.filter((p) => p.stock === 0).length,
      lowStock: products.filter((p) => p.stock > 0 && p.stock <= p.reorderLevel).length,
      stockValuePKR: products.reduce((sum, p) => sum + p.stock * p.price, 0),
    },
  });
}