// Sample (fictional) data for a small grocery shop. Prices are in PKR.

export interface Product {
  sku: string;
  name: string;
  category: string;
  price: number; // price of one unit in PKR
  stock: number; // units currently on the shelf
  reorderLevel: number; // at or below this number the product is "low stock"
}

export interface Sale {
  id: string;
  date: string; // YYYY-MM-DD
  sku: string;
  quantity: number;
}

export const products: Product[] = [
  { sku: "P-001", name: "Basmati Rice 5kg", category: "Grains", price: 2450, stock: 40, reorderLevel: 15 },
  { sku: "P-002", name: "Cooking Oil 5L", category: "Oil & Ghee", price: 3900, stock: 12, reorderLevel: 15 },
  { sku: "P-003", name: "Sugar 1kg", category: "Grains", price: 170, stock: 150, reorderLevel: 50 },
  { sku: "P-004", name: "Tea Leaves 950g", category: "Beverages", price: 1650, stock: 8, reorderLevel: 10 },
  { sku: "P-005", name: "Milk 1L", category: "Dairy", price: 290, stock: 60, reorderLevel: 30 },
  { sku: "P-006", name: "Wheat Flour 10kg", category: "Grains", price: 1750, stock: 25, reorderLevel: 20 },
  { sku: "P-007", name: "Red Lentils 1kg", category: "Pulses", price: 320, stock: 0, reorderLevel: 20 },
  { sku: "P-008", name: "Shampoo 400ml", category: "Personal Care", price: 780, stock: 18, reorderLevel: 10 },
  { sku: "P-009", name: "Bath Soap", category: "Personal Care", price: 120, stock: 90, reorderLevel: 40 },
  { sku: "P-010", name: "Biscuits Family Pack", category: "Snacks", price: 150, stock: 5, reorderLevel: 25 },
  { sku: "P-011", name: "Detergent Powder 1kg", category: "Household", price: 560, stock: 33, reorderLevel: 15 },
  { sku: "P-012", name: "Mineral Water 1.5L", category: "Beverages", price: 110, stock: 120, reorderLevel: 60 },
];

export const sales: Sale[] = [
  { id: "S-1001", date: "2026-12-01", sku: "P-001", quantity: 4 },
  { id: "S-1002", date: "2026-12-01", sku: "P-003", quantity: 20 },
  { id: "S-1003", date: "2026-12-02", sku: "P-002", quantity: 3 },
  { id: "S-1004", date: "2026-12-02", sku: "P-005", quantity: 15 },
  { id: "S-1005", date: "2026-12-03", sku: "P-004", quantity: 6 },
  { id: "S-1006", date: "2026-12-04", sku: "P-006", quantity: 5 },
  { id: "S-1007", date: "2026-12-05", sku: "P-007", quantity: 12 },
  { id: "S-1008", date: "2026-12-06", sku: "P-010", quantity: 18 },
  { id: "S-1009", date: "2026-12-07", sku: "P-012", quantity: 30 },
  { id: "S-1010", date: "2026-12-08", sku: "P-009", quantity: 22 },
  { id: "S-1011", date: "2026-12-09", sku: "P-001", quantity: 6 },
  { id: "S-1012", date: "2026-12-10", sku: "P-008", quantity: 7 },
  { id: "S-1013", date: "2026-12-11", sku: "P-011", quantity: 9 },
  { id: "S-1014", date: "2026-12-12", sku: "P-002", quantity: 5 },
  { id: "S-1015", date: "2026-12-13", sku: "P-005", quantity: 25 },
  { id: "S-1016", date: "2026-12-14", sku: "P-010", quantity: 12 },
  { id: "S-1017", date: "2026-12-15", sku: "P-004", quantity: 4 },
  { id: "S-1018", date: "2026-12-16", sku: "P-003", quantity: 35 },
];