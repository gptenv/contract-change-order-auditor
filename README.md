# Contract Change Order Auditor

Compare a base contract, approved or pending change orders, and a final invoice. It flags omitted approved changes, billings for pending/rejected/withdrawn changes, mismatched change-order amounts, approval timestamps later than the invoice issue date, and invoice arithmetic differences.

This is a structured-record consistency check. It does not read documents or messages, authenticate approval, verify completed work or payment, or determine legal entitlement. Compare totals on the same basis; taxes, deposits, retainage, and progress invoices are not modeled.

## Try it

- [Live service](https://contract-change-order-auditor.defcronyke.workers.dev/)
- [Free sample](https://contract-change-order-auditor.defcronyke.workers.dev/example)
- [MCP endpoint](https://contract-change-order-auditor.defcronyke.workers.dev/mcp)
- [OpenAPI](https://contract-change-order-auditor.defcronyke.workers.dev/openapi.json)
- [Payment options](https://contract-change-order-auditor.defcronyke.workers.dev/payments)

The MCP preview is free for up to 3 change orders and 5 invoice lines. Full reports accept up to 500 change orders and 1,000 invoice lines and cost 0.05 USDC on Base using x402. If Stripe is configured, a CAD $0.50 Checkout flow returns the report after payment is verified for the exact submitted input.

Manual EVM, Bitcoin, Interac e-Transfer, and PayPal arrangements require confirming terms first. Manual transfers do not automatically unlock a report.

## Input model

Amounts are integer minor units. The base contract, each change order, and the final invoice must use the same currency and comparable amount basis. Each invoice line references the base contract ID or a change-order ID. Approved changes may add or credit an amount; pending, rejected, and withdrawn changes should not be billed as approved work.

## Development

```sh
npm ci
npm test
npm run build
```

Set `STRIPE_SECRET_KEY` as a Worker secret to enable hosted Stripe Checkout. Without it, card checkout stays disabled. Never commit the secret.

## Research

See [MARKET_RESEARCH.md](MARKET_RESEARCH.md) for source links, alternatives, and limitations.

## License

MIT. See [LICENSE](LICENSE).
