import { z } from 'zod';
import { createProductWorker } from './product-worker.mjs';
import { auditChangeOrderInvoice, example } from './audit.mjs';
import { changeOrderInputSchema } from './mcp-server.mjs';
export default createProductWorker({operationId:'audit_contractor_change_order_invoice',name:'Contract Change Order Auditor',path:'/v1/audit',description:'Compare a base contract, approved or pending change orders, and a structured final invoice to surface omitted approved changes, unapproved billings, amount discrepancies, and arithmetic mismatches.',price:'0.05',example,schema:z.toJSONSchema(changeOrderInputSchema),mcpInputSchema:changeOrderInputSchema,run:auditChangeOrderInvoice,privacy:'Provide structured contract and invoice amounts only. The service does not read or retain contracts, texts, signatures, photos, or payment records, and it cannot decide legal entitlement.',guide:[{href:'/example',label:'Try the free sample'}]});
