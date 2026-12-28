const { sql }=require("../../lib/db");
const { requireUser }=require("../../lib/auth");
const { send,method,body }=require("../../lib/http");
const allowed=["paid","processing","ready","out_for_delivery","completed","cancelled"];
module.exports=async(req,res)=>{
 try{
  const u=await requireUser(req,["admin","staff"]);
  if(req.method==="GET"){
   const rows=await sql`SELECT o.id,o.order_number,o.file_name,o.file_url,o.total,o.status,o.payment_status,o.fulfilment,o.delivery_address,o.created_at,u.name AS customer_name,u.email,u.phone FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC LIMIT 300`;
   return send(res,200,{orders:rows});
  }
  if(req.method==="PATCH"){
   const b=body(req), id=String(b.orderId||""), status=String(b.status||"");
   if(!allowed.includes(status)) return send(res,400,{error:"Invalid order status."});
   const rows=await sql`UPDATE orders SET status=${status},updated_at=NOW() WHERE id=${id} AND payment_status='paid' RETURNING id`;
   if(!rows.length) return send(res,404,{error:"Paid order not found."});
   await sql`INSERT INTO order_events(order_id,actor_id,event,note) VALUES(${id},${u.id},'status_updated',${status})`;
   return send(res,200,{updated:true});
  }
  return send(res,405,{error:"Method not allowed."});
 }catch(e){return send(res,e.message==="UNAUTHORIZED"?401:403,{error:"Admin or staff access required."});}
};