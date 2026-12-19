# Inventory & Sales MCP Assistant

A remote [MCP](https://modelcontextprotocol.io/) server for a small retail shop. It lets an AI assistant such as Claude answer everyday business questions: what is in stock, what is running low, can we fill this order, and how were sales this week.

- **Live MCP endpoint:** `https://inventory-sales-mcp.qurat-mcp-2026.workers.dev/mcp`
- **Stack:** TypeScript, Cloudflare Workers, MCP SDK, Zod, Vitest
- **Data:** a small fictional grocery shop (12 products, 18 sales between 2026-12-01 and 2026-12-16, prices in PKR)

## Demo

Claude connected to the live server through a custom connector:

| Low stock | Order check | Sales summary |
| --- | --- | --- |
| ![Low stock](screenshots/01-low-stock.png) | ![Order check](screenshots/02-order-check.png) | ![Sales summary](screenshots/03-sales-summary.png) |

Demo video: _(YouTube link)_

## Tools

| Tool | What it does | Inputs |
| --- | --- | --- |
| `search_products` | Finds products by name, SKU or category (case-insensitive, partial match) and returns a short list with price and stock | `query` |
| `get_product` | Returns all details of one product | `sku` |
| `check_stock` | Says whether a product is available and, if a quantity is given, whether the shop has enough and how many units it is short | `sku`, optional `quantity` |
| `list_low_stock` | Lists low and out-of-stock products, lowest stock first. By default each product uses its own reorder level | optional `threshold` |
| `sales_summary` | Total units and revenue, top 3 products by revenue, and an inventory snapshot, for an optional date range | optional `from`, `to` (`YYYY-MM-DD`) |

Example questions to ask Claude:

- "Which products are low on stock or out of stock?"
- "A customer wants 30 units of Tea Leaves 950g. Do we have enough?"
- "Give me a sales summary for 1 to 7 December 2026. Which products earned the most?"

## Project structure

```
src/
  data.ts             sample products and sales (fictional)
  inventory.ts        business logic, plain functions with no MCP code
  index.ts            MCP server: tool names, descriptions and input schemas
  inventory.test.ts   Vitest tests for the business logic
wrangler.jsonc        Cloudflare Worker config
```

## Run it yourself

Requires Node.js 24 or newer.

```bash
npm install
npm run dev          # server at http://127.0.0.1:8787/mcp
npm test             # run the tests
npm run typecheck    # wrangler types && tsc
npm run deploy       # deploy to your own Cloudflare account (npx wrangler login first)
```

To try it locally, run `npx @modelcontextprotocol/inspector`, add a Streamable HTTP server with the URL `http://127.0.0.1:8787/mcp`, then open the Tools tab.

## Connect it to Claude

In Claude go to Settings, Plugins, Connectors, Add custom connector. Use the live URL above and choose "No sign-in" (the server has no authentication, see Limitations).

## Technical decisions

- **Stateless server.** A new `McpServer` is built for every request through Cloudflare's `createMcpHandler`, so nothing is kept in memory between calls. Any copy of the Worker can answer any request.
- **Logic separated from the MCP layer.** All business rules live in `src/inventory.ts` as plain functions that return `{ ok: true, data }` or `{ ok: false, error }`. `src/index.ts` only describes the tools and converts those results into MCP replies. This made the logic easy to test without any MCP setup.
- **Input validation twice.** Zod schemas reject bad input at the tool boundary (empty text, fractional quantity, badly formatted dates). The functions also validate their own arguments, so they stay safe if called directly from tests.
- **Errors the model can use.** Invalid input never crashes the server. The tool returns `isError: true` with a plain message and a hint, for example `No product with SKU "XYZ". Use search_products to find the right SKU.`
- **A few focused tools.** Search returns a short list and `get_product` returns the full record, so the model can pick the right tool. `check_stock` handles both "is it in stock?" and "is this quantity available?".
- **Per-product reorder levels.** A cheap bulk item and an expensive slow item should not share one threshold, so each product has its own `reorderLevel`.
- **Data in code.** Workers have no file system, so the sample data is a TypeScript module. A real shop would use a database.

## Tests

`npm test` runs 20 tests covering normal use, edge cases (quantity exactly equal to stock, range with only a start date) and invalid input (unknown SKU, fractional quantity, negative threshold, start date after end date, wrong date format, empty date range). The expected sales numbers were worked out from the sample data with a script, not copied from the tool's own output.

## How I used AI tools

I built this with Claude as a coding partner in chat. Claude drafted most of the TypeScript, and I pasted it into the project, ran it and checked it. What I did myself:

- Set up the GitHub repo, the Cloudflare account, Wrangler login and deployment.
- Ran type checking, the tests and the MCP Inspector, and tested each tool with normal and invalid input.
- Found and fixed real problems along the way: a Wrangler compatibility date newer than my local runtime supported, code pasted outside the server function, and two TypeScript type errors in my tests that only showed up with `tsc`.
- Ran type checking, the tests and the MCP Inspector, and tested each tool with normal and invalid input. This exposed problems in Claude's first drafts, for example a Wrangler compatibility date newer than my local runtime supported, code pasted outside the server function, and two TypeScript type errors in my tests that only `tsc` caught. Claude helped fix them and I re-ran everything to confirm.
- Claude's hand-calculated sales total was wrong; I compared it with the tool's actual output, and the numbers were recomputed from the data with a script before being used in the tests.
- Connected the deployed server to Claude and asked real questions to confirm the answers match the tests.

## Limitations and next steps

- The server is read-only and the data is a fixed sample, so it never changes between requests.
- The endpoint has **no authentication**, which is fine for fictional demo data but not for a real shop. Next step: sign-in, per-shop data and a database such as Neon or D1.
- Possible new tools: record a sale, restock a product, export a low-stock list.

## License

MIT
