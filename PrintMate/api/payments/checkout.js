const { sql } = require("../../lib/db");
const { requireUser } = require("../../lib/auth");
const { send, method, body } = require("../../lib/http");
module.exports=async(req,res)=>{
 if(!method(req,res,["POST"])) return;
 try{
  const u=await requireUser(req), b=body(req), orderId=String(b.orderId||"");
  const rows=await sql`SELECT id,order_number,total,payment_status FROM orders WHERE id=${orderId} AND user_id=${u.id} LIMIT 1`;
  const order=rows[0]; if(!order) return send(res,404,{error:"Order not found."});
  if(order.payment_status==="paid") return send(res,409,{error:"This order is already paid."});
  if(!process.env.INTASEND_API_KEY||!process.env.APP_URL) return send(res,503,{error:"Payment service is not configured."});
  const response=await fetch("https://payment.intasend.com/api/v1/checkout/",{
   method:"POST",headers:{"Content-Type":"application/json","Authorization":`Bearer ${process.env.INTASEND_API_KEY}`},
   body:JSON.stringify({public_key:process.env.INTASEND_PUBLISHABLE_KEY,amount:Number(order.total),currency:"KES",email:u.email,phone_number:u.phone,api_ref:order.order_number,redirect_url:`${process.env.APP_URL}/payment-return.html?order=${order.id}`,comment:`PrintMate ${order.order_number}`})
  });
  const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.url) { console.error("IntaSend checkout",response.status,data); return send(res,502,{error:"Could not start payment. Please try again.",provider_status:response.status});}
  const invoice=String(data.invoice_id||data.id||"");
  await sql`INSERT INTO payments(order_id,invoice_id,checkout_url,amount,status,raw_response) VALUES(${order.id},${invoice||null},${data.url},${order.total},'pending',${JSON.stringify(data)}::jsonb)`;
  await sql`UPDATE orders SET payment_status='pending',payment_invoice_id=${invoice||null},updated_at=NOW() WHERE id=${order.id}`;
  return send(res,200,{checkoutUrl:data.url});
 }catch(e){if(e.message==="UNAUTHORIZED"||e.message==="FORBIDDEN")return send(res,401,{error:"Please sign in again."});console.error("checkout",e);return send(res,500,{error:"Payment could not be initiated."});}
};