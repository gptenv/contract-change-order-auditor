const MAX_CHANGES = 500;
const MAX_LINES = 1000;
const MAX_TEXT = 180;
function text(value, path) { if (typeof value !== 'string' || !value.trim() || value.length > MAX_TEXT) throw new Error(`${path} must be a non-empty string of at most ${MAX_TEXT} characters.`); return value.trim(); }
function nonNegative(value, path) { if (!Number.isSafeInteger(value) || value < 0) throw new Error(`${path} must be a non-negative safe integer.`); return value; }
function signed(value, path) { if (!Number.isSafeInteger(value)) throw new Error(`${path} must be a safe integer.`); return value; }
function isoDate(value, path) {
  if (value === undefined) return null;
  const validShape = typeof value === 'string' && (/^\d{4}-\d{2}-\d{2}$/.test(value) || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value));
  const date = validShape ? new Date(value) : null;
  const datePart = typeof value === 'string' ? value.slice(0, 10) : '';
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== datePart) throw new Error(`${path} must be a valid ISO date or UTC timestamp.`);
  return value;
}
function approvedAfterInvoice(approvedAt, issuedAt) {
  const approvedDay = approvedAt.slice(0, 10), invoiceDay = issuedAt.slice(0, 10);
  if (approvedDay !== invoiceDay) return approvedDay > invoiceDay;
  return approvedAt.includes('T') && issuedAt.includes('T') && Date.parse(approvedAt) > Date.parse(issuedAt);
}
function normalize(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('input must be an object.');
  const currency = text(input.currency, 'currency').toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('currency must be a three-letter code.');
  const base = input.base_contract;
  if (!base || typeof base !== 'object' || Array.isArray(base)) throw new Error('base_contract must be an object.');
  const contractId = text(base.id, 'base_contract.id');
  const contractAmount = nonNegative(base.amount_minor, 'base_contract.amount_minor');
  if (!Array.isArray(input.change_orders) || input.change_orders.length > MAX_CHANGES) throw new Error(`change_orders must contain at most ${MAX_CHANGES} records.`);
  const seenOrders = new Set();
  const changes = input.change_orders.map((order, i) => {
    const path = `change_orders[${i}]`;
    if (!order || typeof order !== 'object' || Array.isArray(order)) throw new Error(`${path} must be an object.`);
    const id = text(order.id, `${path}.id`);
    if (seenOrders.has(id)) throw new Error(`change_orders contains duplicate id ${id}.`);
    seenOrders.add(id);
    if (!['approved', 'pending', 'rejected', 'withdrawn'].includes(order.status)) throw new Error(`${path}.status is invalid.`);
    return { id, status: order.status, amount: signed(order.amount_minor, `${path}.amount_minor`), approvedAt: isoDate(order.approved_at, `${path}.approved_at`) };
  });
  const invoice = input.final_invoice;
  if (!invoice || typeof invoice !== 'object' || Array.isArray(invoice)) throw new Error('final_invoice must be an object.');
  const invoiceTotal = nonNegative(invoice.total_minor, 'final_invoice.total_minor');
  const issuedAt = isoDate(invoice.issued_at, 'final_invoice.issued_at');
  if (!Array.isArray(invoice.lines) || invoice.lines.length > MAX_LINES) throw new Error(`final_invoice.lines must contain at most ${MAX_LINES} rows.`);
  const lineIds = new Set();
  const lines = invoice.lines.map((line, i) => {
    const path = `final_invoice.lines[${i}]`;
    if (!line || typeof line !== 'object' || Array.isArray(line)) throw new Error(`${path} must be an object.`);
    const id = text(line.id, `${path}.id`);
    if (lineIds.has(id)) throw new Error(`final_invoice.lines contains duplicate id ${id}.`);
    lineIds.add(id);
    if (!['base_contract', 'change_order'].includes(line.source_type)) throw new Error(`${path}.source_type is invalid.`);
    return { id, sourceType: line.source_type, sourceId: text(line.source_id, `${path}.source_id`), amount: signed(line.amount_minor, `${path}.amount_minor`) };
  });
  return { currency, contractId, contractAmount, changes, invoiceTotal, issuedAt, lines };
}
export function auditChangeOrderInvoice(input) {
  const n = normalize(input), findings = [], add = (code, severity, details = {}) => findings.push({ code, severity, ...details });
  const changes = new Map(n.changes.map(x => [x.id, x])), billedByChange = new Map();
  let billedBase = 0, lineSum = 0;
  for (const line of n.lines) {
    lineSum += line.amount;
    if (!Number.isSafeInteger(lineSum)) throw new Error('Invoice line sum exceeds safe integer precision.');
    if (line.sourceType === 'base_contract') {
      if (line.sourceId !== n.contractId) add('unknown_base_contract_reference', 'block', { line_id: line.id, source_id: line.sourceId });
      billedBase += line.amount;
    } else {
      const change = changes.get(line.sourceId);
      if (!change) { add('unknown_change_order_reference', 'block', { line_id: line.id, change_order_id: line.sourceId }); continue; }
      billedByChange.set(change.id, (billedByChange.get(change.id) ?? 0) + line.amount);
    }
  }
  if (!Number.isSafeInteger(billedBase) || [...billedByChange.values()].some(x => !Number.isSafeInteger(x))) throw new Error('Grouped invoice amount exceeds safe integer precision.');
  if (billedBase !== n.contractAmount) add('base_contract_amount_mismatch', 'review', { approved_minor: n.contractAmount, invoiced_minor: billedBase, delta_minor: billedBase - n.contractAmount });
  for (const change of n.changes) {
    const billed = billedByChange.get(change.id) ?? 0;
    if (change.status === 'approved') {
      if (billed === 0 && change.amount !== 0) add('approved_change_not_billed', 'review', { change_order_id: change.id, approved_minor: change.amount });
      else if (billed !== change.amount) add('change_order_amount_mismatch', 'review', { change_order_id: change.id, approved_minor: change.amount, invoiced_minor: billed, delta_minor: billed - change.amount });
      if (change.approvedAt && n.issuedAt && approvedAfterInvoice(change.approvedAt, n.issuedAt)) add('change_approved_after_invoice', 'review', { change_order_id: change.id, approved_at: change.approvedAt, invoice_issued_at: n.issuedAt });
    } else if (billed !== 0) add('unapproved_change_billed', 'block', { change_order_id: change.id, status: change.status, invoiced_minor: billed });
  }
  const authorizedTotal = n.contractAmount + n.changes.filter(x => x.status === 'approved').reduce((sum, x) => sum + x.amount, 0);
  if (!Number.isSafeInteger(authorizedTotal) || authorizedTotal < 0) throw new Error('Approved contract plus changes must remain a non-negative safe integer.');
  if (lineSum !== n.invoiceTotal) add('invoice_lines_do_not_sum', 'block', { line_sum_minor: lineSum, invoice_total_minor: n.invoiceTotal });
  if (n.invoiceTotal !== authorizedTotal) add('invoice_total_differs_from_approved_scope', 'review', { expected_minor: authorizedTotal, invoice_total_minor: n.invoiceTotal, delta_minor: n.invoiceTotal - authorizedTotal });
  const blocking = findings.filter(x => x.severity === 'block').length;
  return { finding_count: findings.length, blocking_finding_count: blocking, review_finding_count: findings.length - blocking,
    status: blocking ? 'blocking_discrepancies' : findings.length ? 'review_discrepancies' : 'matches_supplied_records',
    currency: n.currency, base_contract_minor: n.contractAmount, approved_change_orders: n.changes.filter(x => x.status === 'approved').length,
    expected_authorized_total_minor: authorizedTotal, final_invoice_total_minor: n.invoiceTotal, findings,
    limitations: [
      'This compares only structured amounts and statuses supplied by the caller; it does not read contracts, texts, signatures, photos, time records, or invoices.',
      'It does not verify who approved a change, the legal sufficiency of approval, whether work was performed, or whether the invoice was paid.',
      'Use the same currency and amount basis for contract, changes, and invoice. Taxes, deposits, retainage, progress billing, credits outside change orders, and other deductions are not modeled.',
      'A clean report is not proof of contractual entitlement or payment. Review source documents and local requirements.',
      'Inputs are processed in memory and are not retained.'
    ] };
}
export const example = {
  currency: 'CAD', base_contract: { id: 'quote-104', amount_minor: 180000 },
  change_orders: [
    { id: 'CO-01', status: 'approved', amount_minor: 12500, approved_at: '2026-11-20T14:00:00Z' },
    { id: 'CO-02', status: 'pending', amount_minor: 7500 },
    { id: 'CO-03', status: 'approved', amount_minor: 9000, approved_at: '2026-11-28T10:00:00Z' }
  ],
  final_invoice: { issued_at: '2026-11-27T16:00:00Z', total_minor: 204000, lines: [
    { id: 'L-1', source_type: 'base_contract', source_id: 'quote-104', amount_minor: 180000 },
    { id: 'L-2', source_type: 'change_order', source_id: 'CO-01', amount_minor: 12500 },
    { id: 'L-3', source_type: 'change_order', source_id: 'CO-02', amount_minor: 7500 },
    { id: 'L-4', source_type: 'change_order', source_id: 'CO-03', amount_minor: 4000 }
  ] }
};
