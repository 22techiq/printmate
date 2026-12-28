const {sql}=require("../../lib/db"); const {requireUser}=require("../../lib/auth"); const {send,method}=require("../../lib/http");
module.exports=async(req,res)=>{
 if(!method(req,res,["GET"]))return;
 try{await requireUser(req,["admin"]); const rows=await sql`SELECT COUNT(*)::int AS orders,COUNT(*) FILTER(WHERE payment_status='paid')::int AS paid_orders,COALESCE(SUM(total) FILTER(WHERE payment_status='paid'),0)::numeric(12,2) AS revenue,COUNT(*) FILTER(WHERE status IN ('paid','processing'))::int AS active_orders FROM orders`; const users=await sql`SELECT COUNT(*)::int AS customers FROM users WHERE role='customer'`; return send(res,200,{...rows[0],...users[0]});}
 catch(e){return send(res,403,{error:"Administrator access required."});}
};