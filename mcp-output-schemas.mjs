import { z } from 'zod';
const count=z.number().int().nonnegative(), record=z.record(z.string(),z.json());
export const comparisonOutputs={audit_contractor_change_order_invoice:z.object({finding_count:count,blocking_finding_count:count,review_finding_count:count,status:z.enum(['blocking_discrepancies','review_discrepancies','matches_supplied_records']),currency:z.string(),base_contract_minor:z.number().int(),approved_change_orders:count,expected_authorized_total_minor:z.number().int(),final_invoice_total_minor:z.number().int(),findings:z.array(record),limitations:z.array(z.string())})};
