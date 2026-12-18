import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import {
  checkStock,
  getProduct,
  listLowStock,
  salesSummary,
  searchProducts,
  type Result,
} from "./inventory";

// Inventory ka jawab MCP ke jawab mein badalta hai: kamyab ya isError wala.
function reply(result: Result<unknown>) {
  if (!result.ok) {
    return { isError: true, content: [{ type: "text" as const, text: result.error }] };
  }
  return { content: [{ type: "text" as const, text: JSON.stringify(result.data, null, 2) }] };
}

const Sku = z.string().trim().min(1).describe("Product SKU, for example P-001");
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
        query: z.string().trim().min(1).describe("Text to look for, for example 'rice', 'dairy' or 'P-003'"),
      }),
    },
    async ({ query }) => reply(searchProducts(query)),
  );

  server.registerTool(
    "get_product",
    {
      description: "Get all details of one product by its SKU, for example P-001.",
      inputSchema: z.object({ sku: Sku }),
    },
    async ({ sku }) => reply(getProduct(sku)),
  );

  server.registerTool(
    "check_stock",
    {
      description:
        "Check if a product is available and how many units are in stock. " +
        "Pass quantity to find out if the shop has enough for an order.",
      inputSchema: z.object({
        sku: Sku,
        quantity: z
          .number()
          .int()
          .positive()
          .optional()
          .describe("Units the customer wants (whole number, at least 1)"),
      }),
    },
    async ({ sku, quantity }) => reply(checkStock(sku, quantity)),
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
    async ({ threshold }) => reply(listLowStock(threshold)),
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
    async ({ from, to }) => reply(salesSummary(from, to)),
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