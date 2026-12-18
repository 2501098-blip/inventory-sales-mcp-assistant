import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { products, sales } from "./data";

// Helpers: har tool ka jawab ek hi shakal mein wapas jata hai.
function ok(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

function fail(message: string) {
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}

const DateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD");

// Yeh function HAR request pe chalta hai aur naya server banata hai (stateless).
function createServer() {
  const server = new McpServer({
    name: "inventory-sales-mcp",
    version: "1.0.0",
  });

  server.registerTool(
    "search_products",
    {
      description:
        "Search products by name, SKU or category (case-insensitive, partial match). " +
        "Returns a short list with price and stock. Use get_product for full details.",
      inputSchema: z.object({
        query: z
          .string()
          .trim()
          .min(1)
          .describe("Text to look for, for example 'rice', 'dairy' or 'P-003'"),
      }),
    },
    async ({ query }) => {
      const q = query.toLowerCase();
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
        return fail(`No products match "${query}". Try a shorter word or a category name.`);
      }
      return ok({ count: matches.length, products: matches });
    },
  );

  server.registerTool(
    "get_product",
    {
      description: "Get all details of one product by its SKU, for example P-001.",
      inputSchema: z.object({
        sku: z.string().trim().min(1).describe("Product SKU, for example P-001"),
      }),
    },
    async ({ sku }) => {
      const product = products.find((p) => p.sku.toLowerCase() === sku.toLowerCase());
      if (!product) {
        return fail(`No product with SKU "${sku}". Use search_products to find the right SKU.`);
      }
      return ok(product);
    },
  );

  server.registerTool(
    "check_stock",
    {
      description:
        "Check if a product is available and how many units are in stock. " +
        "Pass quantity to find out if the shop has enough for an order.",
      inputSchema: z.object({
        sku: z.string().trim().min(1).describe("Product SKU, for example P-001"),
        quantity: z
          .number()
          .int()
          .positive()
          .optional()
          .describe("Units the customer wants (whole number, at least 1)"),
      }),
    },
    async ({ sku, quantity }) => {
      const product = products.find((p) => p.sku.toLowerCase() === sku.toLowerCase());
      if (!product) {
        return fail(`No product with SKU "${sku}". Use search_products to find the right SKU.`);
      }
      const base = {
        sku: product.sku,
        name: product.name,
        stock: product.stock,
        available: product.stock > 0,
      };
      if (quantity === undefined) return ok(base);
      return ok({
        ...base,
        requested: quantity,
        enough: product.stock >= quantity,
        shortBy: Math.max(0, quantity - product.stock),
      });
    },
  );

  server.registerTool(
    "list_low_stock",
    {
      description:
        "List products that are low or out of stock, lowest stock first. " +
        "By default a product is low when its stock is at or below its own reorder level. " +
        "Pass threshold to use one number for all products instead.",
      inputSchema: z.object({
        threshold: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe("Optional: treat products with this many units or fewer as low"),
      }),
    },
    async ({ threshold }) => {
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
      return ok({ count: low.length, products: low });
    },
  );

  server.registerTool(
    "sales_summary",
    {
      description:
        "Summarize sales (units and revenue in PKR) with the top sellers, plus a snapshot of inventory. " +
        "Optionally limit sales to a date range. Sample data covers 2026-12-01 to 2026-12-16.",
      inputSchema: z.object({
        from: DateText.optional().describe("Start date, YYYY-MM-DD (inclusive)"),
        to: DateText.optional().describe("End date, YYYY-MM-DD (inclusive)"),
      }),
    },
    async ({ from, to }) => {
      if (from && to && from > to) {
        return fail(`"from" (${from}) must not be after "to" (${to}).`);
      }
      const inRange = sales.filter((s) => (!from || s.date >= from) && (!to || s.date <= to));
      if (inRange.length === 0) {
        return fail("No sales found in that date range. Sample data covers 2026-12-01 to 2026-12-16.");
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

      return ok({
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
    },
  );

  return server;
}

// Handler ek baar banta hai, lekin har request pe createServer chalata hai.
const handler = createMcpHandler(createServer);

export default {
  fetch(request, env, ctx) {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler;