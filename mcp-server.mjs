import { env } from 'cloudflare:workers';
import { McpServer } from '@modelcontextprotocol/server';
import { createMcpHandler } from 'agents/mcp/server';
import { z } from 'zod';
import { createStripeCheckoutSession, retrieveStripePaidReport } from './stripe-payment.mjs';
const change = z.object({ id:z.string().min(1).max(180), status:z.enum(['approved','pending','rejected','withdrawn']), amount_minor:z.number().int().safe(), approved_at:z.string().optional() });
const line = z.object({ id:z.string().min(1).max(180), source_type:z.enum(['base_contract','change_order']), source_id:z.string().min(1).max(180), amount_minor:z.number().int().safe() });
export const changeOrderInputSchema = z.object({ currency:z.string().length(3), base_contract:z.object({id:z.string().min(1).max(180),amount_minor:z.number().int().nonnegative().safe()}), change_orders:z.array(change).max(500), final_invoice:z.object({issued_at:z.string().optional(),total_minor:z.number().int().nonnegative().safe(),lines:z.array(line).max(1000)}) });
const resultText = value => ({content:[{type:'text',text:JSON.stringify(value)}]});
export function createChangeOrderMcpHandler({name,run,origin}) { return createMcpHandler(()=>{
 const server=new McpServer({name,version:'0.1.0'});
 const preview=changeOrderInputSchema.extend({change_orders:z.array(change).max(3),final_invoice:z.object({issued_at:z.string().optional(),total_minor:z.number().int().nonnegative().safe(),lines:z.array(line).max(5)})});
 server.registerTool('preview_change_order_invoice_audit',{description:'Free preview: reconcile a base contract, up to 3 change orders and a final invoice. Flags billed pending/rejected changes, omitted approved changes, mismatched amounts and arithmetic differences. It does not verify source evidence or legal authority.',inputSchema:preview},async input=>{try{return resultText(run(input))}catch(error){return {...resultText({error:error.message}),isError:true}}});
 server.registerTool('create_change_order_audit_checkout',{description:'Create a CAD $0.50 Stripe Checkout session for a full structured comparison, up to 500 change orders. Checkout charges only after the user completes it.',inputSchema:changeOrderInputSchema},async input=>{if(!env.STRIPE_SECRET_KEY)return {...resultText({error:'Stripe is not configured for this service.'}),isError:true};try{return resultText(await createStripeCheckoutSession({input,origin,secretKey:env.STRIPE_SECRET_KEY,productName:name}))}catch(error){return {...resultText({error:error.message}),isError:true}}});
 server.registerTool('retrieve_paid_change_order_audit',{description:'Retrieve the full report after Stripe confirms payment for this exact input.',inputSchema:{input:changeOrderInputSchema,session_id:z.string().regex(/^cs_(test_|live_)?[A-Za-z0-9]+$/)}},async({input,session_id:sessionId})=>{if(!env.STRIPE_SECRET_KEY)return {...resultText({error:'Stripe is not configured for this service.'}),isError:true};try{return resultText(await retrieveStripePaidReport({input,sessionId,secretKey:env.STRIPE_SECRET_KEY,productName:name,run}))}catch(error){return {...resultText({error:error.message}),isError:true}}});
 return server;
},{route:'/mcp',legacy:'stateless'}); }
