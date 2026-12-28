// IMPORTANT: configure the webhook URL in IntaSend and verify signatures against the
// current IntaSend webhook documentation before accepting live payments.
const { sql } = require("../../lib/db");
const { send, method, body } = require("../../lib/http");
module.exports=async(req,res)=>{
 if(!method(req,res,["POST"])) return;
 try{
  const b=body(req);
  const invoice=String(b.invoice_id||b.invoice||b.id||"");
  const state=String(b.state||b.status||"").toLowerCase();
  if(!invoice) return send(res,400,{error:"Missing invoice reference."});
  // Fail closed unless the provider's signature verification is implemented/configured.
  // Never mark an order paid based only on a browser redirect.
  const signature=req.headers["x-intasend-signature"];
  if(!process.env.INTASEND_WEBHOOK_SECRET || !signature) return send(res,401,{error:"Webhook signature verification is required."});
  const crypto=require("crypto");
  const raw=typeof req.body==="string"?req.body:JSON.stringify(req.body||{});
  const expected=crypto.createHmac("sha256",process.env.INTASEND_WEBHOOK_SECRET).update(raw).digest("hex");
  const a=Buffer.from(String(signature)), c=Buffer.from(expected);
  if(a.length!==c.length||!crypto.timingSafeEqual(a,c)) return send(res,401,{error:"Invalid webhook signature."});
  const paid=["COMPLETE","COMPLETED","SUCCESS","PAID"].includes(state.toUpperCase());
  const failed=["FAILED","CANCELLED"].includes(state.toUpperCase());
  const ps=paid?"paid":failed?"failed":"pending";
  const p=await sql`UPDATE payments SET status=${ps},raw_response=${JSON.stringify(b)}::jsonb WHERE invoice_id=${invoice} RETURNING order_id`;
  if(p.length && paid){
   await sql`UPDATE orders SET payment_status='paid',status='paid',updated_at=NOW() WHERE id=${p[0].order_id}`;
   await sql`INSERT INTO order_events(order_id,event,note) VALUES(${p[0].order_id},'payment_confirmed','Payment confirmed by provider webhook')`;
  } else if(p.length && failed) await sql`UPDATE orders SET payment_status='failed',updated_at=NOW() WHERE id=${p[0].order_id}`;
  return send(res,200,{received:true});
 }catch(e){console.error("webhook",e);return send(res,500,{error:"Webhook processing failed."});}
};