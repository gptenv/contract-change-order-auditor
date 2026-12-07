# Market research and limits

## Demand signals

Recent contractor discussions describe disputes and lost time when added work is approved in texts but not carried through to the final invoice. A plumbing contractor thread describes disputes over work not written down; another asks for change-order support that keeps the base quote and approved changes visible through invoicing. The Association of the Wall and Ceiling Industry reports that change orders can be a material share of specialty contractors' revenue and that subcontractor logs are often out of alignment with general contractors' records. These are demand signals, not proof that users will pay for a separate audit utility.

Sources: [contractors discussing invoice/change-order handling](https://www.reddit.com/r/Invoice/comments/1y7ruhm/hey_contractors_what_do_you_not_like_about_your/), [AWCI change-order article](https://www.awci.org/media/feature-articles/change-orders-under-pressure-why-wall-and-ceiling-contractors-are-rethinking-the-status-quo/), [scope-creep discussion](https://www.reddit.com/r/smallbusiness/comments/1yc7s6h/handling-scope-creep-when-clients-text-small/).

## Alternatives and competition

Contractor billing and construction platforms already support pieces of this workflow. [FieldsHub](https://fieldshub.com/features/change-orders) describes customer approval and automatic invoice carry-forward; [Joist](https://www.joist.com/) supports estimates, invoices and change orders; [DocGlue](https://www.docglue.com/solutions/construction) offers quote, variation and invoice comparison; and [Mastt](https://www.mastt.com/use-cases/ai-payment-review) markets AI review of construction payment requests against contracts and approved changes. This product is a smaller structured-data consistency check for teams that export records or use an agent. It is not a replacement for those systems, document OCR, signature capture, or legal review.

Search surfaced direct adjacent products, so novelty is narrow and not proven. The product may have no product-market fit; 0.05 USDC is a pricing hypothesis.

## Trial, price, and cost

The free MCP preview accepts up to three change orders and five invoice lines. Full reports accept up to 500 changes and 1,000 invoice lines for 0.05 USDC on Base via x402. Optional Stripe code prices one report at CAD $0.50 but requires a Worker secret. There is no database or object storage binding; inputs are processed in memory.

## Safety and privacy limits

Input values are caller-supplied and not independently verified. The report does not verify approval identity, source messages, contract terms, completed work, payment, statutory requirements, or enforceability. Taxes, deposits, retainage, progress billing, and unrelated credits or deductions must be excluded or normalized before comparing totals. A clean report is not proof that an invoice is legally due.
